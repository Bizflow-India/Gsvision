package gs_vision.service;

import gs_vision.dto.request.QrGenerateRequest;
import gs_vision.dto.request.QrScanValidateRequest;
import gs_vision.dto.response.ProductInventorySummaryDto;
import gs_vision.model.Product;
import gs_vision.model.ProductQrCode;
import gs_vision.model.SystemSettings;
import gs_vision.repository.ProductQrRepository;
import gs_vision.repository.ProductRepository;
import gs_vision.repository.SystemSettingsRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.ExecutionException;

@Slf4j
@Service
public class QrInventoryService {

    private final ProductQrRepository productQrRepository;
    private final ProductRepository productRepository;
    private final QrCodeService qrCodeService;
    private final SystemSettingsRepository settingsRepository;
    private final ActivityLogService activityLogService;

    public QrInventoryService(ProductQrRepository productQrRepository,
                              ProductRepository productRepository,
                              QrCodeService qrCodeService,
                              SystemSettingsRepository settingsRepository,
                              ActivityLogService activityLogService) {
        this.productQrRepository = productQrRepository;
        this.productRepository = productRepository;
        this.qrCodeService = qrCodeService;
        this.settingsRepository = settingsRepository;
        this.activityLogService = activityLogService;
    }

    /**
     * Generates a single common Batch QR Code representing an entire inventory lot/batch.
     * All physical products in this batch will share and display this same QR code.
     * Initial status: UNALLOCATED.
     * Available quantity = total batch quantity.
     * Allocated quantity = 0.
     * Warranty does NOT start during QR generation.
     */
    public List<ProductQrCode> generateBulkQrs(QrGenerateRequest request, String adminEmail)
            throws ExecutionException, InterruptedException {
        Product product = productRepository.findById(request.getProductId())
                .orElseThrow(() -> new NoSuchElementException("Product not found: " + request.getProductId()));

        if (!product.isActive()) {
            throw new IllegalStateException("Cannot generate QR codes for inactive product: " + product.getName());
        }

        int quantity = request.getQuantity();
        if (quantity <= 0 || quantity > 10000) {
            throw new IllegalArgumentException("Batch quantity must be between 1 and 10000 units.");
        }

        LocalDate now = LocalDate.now(WarrantyService.DEFAULT_ZONE);
        String datePrefix = String.format("%04d%02d", now.getYear(), now.getMonthValue());
        String batchId = "BATCH-" + datePrefix + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();

        SystemSettings settings = settingsRepository.getSettings();
        String scanUrlBase = settings.getScanBaseUrl();
        if (!scanUrlBase.endsWith("/")) {
            scanUrlBase += "/";
        }

        long existingCount = productQrRepository.count();
        long seq = existingCount + 1;
        String qrId = "GS-QR-" + datePrefix + "-" + String.format("%05d", seq);

        // Compact 12-char alphanumeric token keeps QR matrix sparse (29x29) so thermal prints scan easily on webcams
        String qrToken = UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();

        String fullScanUrl = scanUrlBase + qrToken;
        String qrDataUrl = qrCodeService.generateQrDataUrl(fullScanUrl, 350, 350);
        String timestamp = Instant.now().toString();

        ProductQrCode batchQr = ProductQrCode.builder()
                .qrId(qrId)
                .qrToken(qrToken)
                .productId(product.getProductId())
                .productName(product.getName())
                .productModel(product.getModelNumber())
                .qrCodeDataUrl(qrDataUrl)
                .totalQuantity(quantity)
                .allocatedQuantity(0)
                .availableQuantity(quantity)
                .status("UNALLOCATED")
                .batchId(batchId)
                .notes(request.getBatchNotes())
                .createdAt(timestamp)
                .updatedAt(timestamp)
                .createdBy(adminEmail)
                .build();

        // Save single batch QR to Firestore
        productQrRepository.save(batchQr);

        activityLogService.log("QR_INVENTORY_GENERATE", "QR_INVENTORY", batchId, adminEmail,
                String.format("Generated Common Batch QR %s for product %s (%s) with %d physical units",
                        qrId, product.getName(), product.getModelNumber(), quantity),
                Map.of("qrId", qrId, "batchId", batchId, "totalQuantity", quantity, "product", product.getName()));

        log.info("Successfully generated common batch QR {} with {} units for product {}",
                qrId, quantity, product.getProductId());

        return List.of(batchQr);
    }

    /**
     * Validation check during scanning:
     * - Validates that the scanned code belongs to a recognized product batch.
     * - Verifies that the batch has available stock.
     * - Checks product model and expected batch ID constraints.
     */
    public Map<String, Object> validateScan(QrScanValidateRequest request)
            throws ExecutionException, InterruptedException {
        String token = request.getEffectiveToken();
        Map<String, Object> result = new HashMap<>();

        if (token.isBlank()) {
            result.put("valid", false);
            result.put("error", "QR code / token is required.");
            return result;
        }

        // If user accidentally scanned a Lot QR code instead of product batch QR code
        if (token.toUpperCase().startsWith("LOT-") || token.toUpperCase().startsWith("GS-LOT-")) {
            result.put("valid", false);
            result.put("error", "This is an allocation Lot number. Please scan the common Batch QR code attached to physical products (GS-QR-...).");
            return result;
        }

        // If token contains full URL, extract token from end
        if (token.contains("/scan/")) {
            token = token.substring(token.lastIndexOf("/scan/") + 6).split("\\?")[0].trim();
        }

        Optional<ProductQrCode> qrOpt = productQrRepository.findByQrToken(token);
        if (qrOpt.isEmpty()) {
            // Also try searching by qrId directly (case-sensitive and uppercase fallback)
            qrOpt = productQrRepository.findById(token);
            if (qrOpt.isEmpty()) {
                qrOpt = productQrRepository.findById(token.toUpperCase());
            }
        }

        if (qrOpt.isEmpty()) {
            result.put("valid", false);
            result.put("error", "QR code not recognized. Ensure this physical sticker was generated in GS Vision QR Inventory.");
            return result;
        }

        ProductQrCode batch = qrOpt.get();

        // Normalize quantities
        int total = batch.getTotalQuantity() > 0 ? batch.getTotalQuantity() : 1;
        int allocated = batch.getAllocatedQuantity();
        int available = batch.getAvailableQuantity() > 0 ? batch.getAvailableQuantity() : (total - allocated);
        batch.setTotalQuantity(total);
        batch.setAllocatedQuantity(allocated);
        batch.setAvailableQuantity(available);

        if ("VOID".equalsIgnoreCase(batch.getStatus())) {
            result.put("valid", false);
            result.put("error", "This batch QR code has been voided / decommissioned.");
            result.put("qr", batch);
            result.put("qrCode", batch);
            return result;
        }

        if ("ALLOCATED".equalsIgnoreCase(batch.getStatus()) || available <= 0) {
            result.put("valid", false);
            result.put("error", String.format("Batch %s is fully allocated (0 of %d units remaining in stock).",
                    batch.getQrId(), total));
            result.put("qr", batch);
            result.put("qrCode", batch);
            return result;
        }

        // Check Product match
        if (request.getExpectedProductId() != null && !request.getExpectedProductId().isBlank()) {
            if (!batch.getProductId().equals(request.getExpectedProductId().trim())) {
                result.put("valid", false);
                result.put("error", String.format("Product mismatch! Scanned QR is for '%s' (%s), but this allocation is for a different product.",
                        batch.getProductName(), batch.getProductModel()));
                result.put("qr", batch);
                result.put("qrCode", batch);
                return result;
            }
        }

        // Check Batch ID match (if allocation was locked to a specific batch)
        if (request.getExpectedBatchQrId() != null && !request.getExpectedBatchQrId().isBlank()) {
            if (!batch.getQrId().equalsIgnoreCase(request.getExpectedBatchQrId().trim())) {
                result.put("valid", false);
                result.put("error", String.format("Batch mismatch! Scanned QR belongs to '%s', but this allocation session is for batch '%s'.",
                        batch.getQrId(), request.getExpectedBatchQrId().trim()));
                result.put("qr", batch);
                result.put("qrCode", batch);
                return result;
            }
        }

        result.put("valid", true);
        result.put("qr", batch);
        result.put("qrCode", batch);
        result.put("batchQrId", batch.getQrId());
        result.put("productModel", batch.getProductModel());
        result.put("totalQuantity", total);
        result.put("allocatedQuantity", allocated);
        result.put("availableQuantity", available);
        return result;
    }

    public List<ProductQrCode> getAllQrs(String search, String productId, String status, int limit)
            throws ExecutionException, InterruptedException {
        return productQrRepository.findAll(search, productId, status, limit);
    }

    public List<ProductQrCode> getAvailableBatches(String productId)
            throws ExecutionException, InterruptedException {
        return productQrRepository.findAvailableByProductId(productId);
    }

    public ProductQrCode getQrById(String qrId) throws ExecutionException, InterruptedException {
        return productQrRepository.findById(qrId)
                .orElseThrow(() -> new NoSuchElementException("Product QR code not found with ID: " + qrId));
    }

    public ProductQrCode getQrByToken(String qrToken) throws ExecutionException, InterruptedException {
        return productQrRepository.findByQrToken(qrToken)
                .orElseThrow(() -> new NoSuchElementException("Product QR code not found with token: " + qrToken));
    }

    public Map<String, Object> getInventoryStats() throws ExecutionException, InterruptedException {
        List<ProductQrCode> allBatches = productQrRepository.findAll(null, null, null, 5000);

        long totalBatches = allBatches.size();
        long totalUnitsGenerated = 0;
        long totalAllocatedUnits = 0;
        long totalAvailableUnits = 0;
        long unallocatedBatches = 0;
        long partiallyAllocatedBatches = 0;
        long fullyAllocatedBatches = 0;

        for (ProductQrCode b : allBatches) {
            int total = b.getTotalQuantity() > 0 ? b.getTotalQuantity() : 1;
            int alloc = b.getAllocatedQuantity();
            int avail = b.getAvailableQuantity() > 0 ? b.getAvailableQuantity() : (total - alloc);

            totalUnitsGenerated += total;
            totalAllocatedUnits += alloc;
            totalAvailableUnits += Math.max(0, avail);

            if (alloc == 0) {
                unallocatedBatches++;
            } else if (avail > 0) {
                partiallyAllocatedBatches++;
            } else {
                fullyAllocatedBatches++;
            }
        }

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalBatches", totalBatches);
        stats.put("totalUnitsGenerated", totalUnitsGenerated);
        stats.put("totalAllocatedUnits", totalAllocatedUnits);
        stats.put("totalAvailableUnits", totalAvailableUnits);
        stats.put("unallocatedBatches", unallocatedBatches);
        stats.put("partiallyAllocatedBatches", partiallyAllocatedBatches);
        stats.put("fullyAllocatedBatches", fullyAllocatedBatches);

        // Aliases for dashboard KPI compatibility
        stats.put("totalGenerated", totalBatches);
        stats.put("unallocated", totalAvailableUnits);
        stats.put("allocated", totalAllocatedUnits);

        return stats;
    }

    /**
     * Returns consolidated inventory summary grouped by Product Type / Product ID.
     * Each product type appears exactly once, consolidating all batches and allocations.
     */
    public List<ProductInventorySummaryDto> getInventoryByProduct(String search, String status)
            throws ExecutionException, InterruptedException {
        CompletableFuture<List<Product>> productsFuture = CompletableFuture.supplyAsync(() -> {
            try {
                return productRepository.findAll();
            } catch (Exception e) {
                throw new CompletionException(e);
            }
        });
        CompletableFuture<List<ProductQrCode>> qrsFuture = CompletableFuture.supplyAsync(() -> {
            try {
                return productQrRepository.findAll(null, null, null, 10000);
            } catch (Exception e) {
                throw new CompletionException(e);
            }
        });

        CompletableFuture.allOf(productsFuture, qrsFuture).join();
        List<Product> products = productsFuture.get();
        List<ProductQrCode> allQrs = qrsFuture.get();

        // Group QRs by productId
        Map<String, List<ProductQrCode>> qrsByProduct = new LinkedHashMap<>();
        for (ProductQrCode qr : allQrs) {
            String pId = qr.getProductId();
            if (pId != null && !pId.isBlank()) {
                qrsByProduct.computeIfAbsent(pId, k -> new ArrayList<>()).add(qr);
            }
        }

        List<ProductInventorySummaryDto> summaries = new ArrayList<>();
        Set<String> processedProductIds = new HashSet<>();

        for (Product product : products) {
            processedProductIds.add(product.getProductId());
            List<ProductQrCode> productQrs = qrsByProduct.getOrDefault(product.getProductId(), Collections.emptyList());

            ProductInventorySummaryDto summary = buildProductSummary(product.getProductId(), product.getProductCode(),
                    product.getName(), product.getModelNumber(), product.getCategory(), product.getImageUrl(),
                    product.getDefaultWarrantyYears(), productQrs);

            if (matchesProductSummaryFilter(summary, search, status)) {
                summaries.add(summary);
            }
        }

        // Process any orphaned QR records whose productId wasn't in products collection
        for (Map.Entry<String, List<ProductQrCode>> entry : qrsByProduct.entrySet()) {
            String pId = entry.getKey();
            if (!processedProductIds.contains(pId)) {
                List<ProductQrCode> orphanedQrs = entry.getValue();
                ProductQrCode sample = !orphanedQrs.isEmpty() ? orphanedQrs.get(0) : null;
                String name = sample != null && sample.getProductName() != null ? sample.getProductName() : pId;
                String model = sample != null && sample.getProductModel() != null ? sample.getProductModel() : pId;

                ProductInventorySummaryDto summary = buildProductSummary(pId, null, name, model, "CCTV", null, 1, orphanedQrs);
                if (matchesProductSummaryFilter(summary, search, status)) {
                    summaries.add(summary);
                }
            }
        }

        // Sort alphabetically by product model / name
        summaries.sort(Comparator.comparing(
                s -> s.getProductModel() != null ? s.getProductModel() : s.getProductName(),
                String.CASE_INSENSITIVE_ORDER));

        return summaries;
    }

    private ProductInventorySummaryDto buildProductSummary(
            String productId, String productCode, String productName, String productModel,
            String category, String imageUrl, int defaultWarrantyYears, List<ProductQrCode> qrs) {

        int total = 0;
        int alloc = 0;
        ProductQrCode primaryQr = null;

        for (ProductQrCode qr : qrs) {
            int qTotal = qr.getTotalQuantity() > 0 ? qr.getTotalQuantity() : 1;
            int qAlloc = qr.getAllocatedQuantity();
            int qAvail = qr.getAvailableQuantity() > 0 ? qr.getAvailableQuantity() : Math.max(0, qTotal - qAlloc);

            total += qTotal;
            alloc += qAlloc;

            // Pick primary QR code: prefer one with available stock and valid QR image data URL
            if (primaryQr == null) {
                primaryQr = qr;
            } else if ((primaryQr.getAvailableQuantity() <= 0 && qAvail > 0) ||
                    (primaryQr.getQrCodeDataUrl() == null && qr.getQrCodeDataUrl() != null)) {
                primaryQr = qr;
            }
        }

        int avail = Math.max(0, total - alloc);
        double percentAlloc = total > 0 ? Math.round(((double) alloc / total) * 100.0) : 0.0;

        String status;
        if (total == 0) {
            status = "NOT_GENERATED";
        } else if (alloc == 0) {
            status = "UNALLOCATED";
        } else if (avail == 0) {
            status = "ALLOCATED";
        } else {
            status = "PARTIALLY_ALLOCATED";
        }

        return ProductInventorySummaryDto.builder()
                .productId(productId)
                .productCode(productCode)
                .productName(productName)
                .productModel(productModel)
                .category(category)
                .imageUrl(imageUrl)
                .defaultWarrantyYears(defaultWarrantyYears)
                .commonQrId(primaryQr != null ? primaryQr.getQrId() : null)
                .commonQrToken(primaryQr != null ? primaryQr.getQrToken() : null)
                .commonQrDataUrl(primaryQr != null ? primaryQr.getQrCodeDataUrl() : null)
                .primaryBatchId(primaryQr != null ? primaryQr.getBatchId() : null)
                .totalQuantity(total)
                .allocatedQuantity(alloc)
                .availableQuantity(avail)
                .allocationPercentage(percentAlloc)
                .status(status)
                .batchCount(qrs.size())
                .batches(qrs)
                .lastGeneratedAt(primaryQr != null ? primaryQr.getCreatedAt() : null)
                .build();
    }

    private boolean matchesProductSummaryFilter(ProductInventorySummaryDto s, String search, String status) {
        if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
            String normalizedStatus = status.trim().toUpperCase();
            if ("IN_PROGRESS".equalsIgnoreCase(normalizedStatus)) {
                normalizedStatus = "PARTIALLY_ALLOCATED";
            }
            if ("FULLY_ALLOCATED".equalsIgnoreCase(normalizedStatus)) {
                normalizedStatus = "ALLOCATED";
            }
            if (!normalizedStatus.equalsIgnoreCase(s.getStatus())) {
                return false;
            }
        }

        if (search != null && !search.isBlank()) {
            String q = search.trim().toLowerCase();
            boolean matchModel = s.getProductModel() != null && s.getProductModel().toLowerCase().contains(q);
            boolean matchName = s.getProductName() != null && s.getProductName().toLowerCase().contains(q);
            boolean matchCategory = s.getCategory() != null && s.getCategory().toLowerCase().contains(q);
            boolean matchQr = s.getCommonQrId() != null && s.getCommonQrId().toLowerCase().contains(q);
            return matchModel || matchName || matchCategory || matchQr;
        }

        return true;
    }
}
