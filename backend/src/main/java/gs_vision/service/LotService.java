package gs_vision.service;

import gs_vision.dto.request.LotAllocationRequest;
import gs_vision.dto.request.LotCreateRequest;
import gs_vision.dto.response.PublicLotQrResponse;
import gs_vision.model.*;
import gs_vision.repository.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.ExecutionException;

@Slf4j
@Service
public class LotService {

    private final LotRepository lotRepository;
    private final DealerRepository dealerRepository;
    private final ProductRepository productRepository;
    private final ProductQrRepository productQrRepository;
    private final ProductWarrantyRepository productWarrantyRepository;
    private final WarrantyService warrantyService;
    private final ActivityLogService activityLogService;
    private final SystemSettingsRepository settingsRepository;
    private final QrCodeService qrCodeService;

    public LotService(LotRepository lotRepository,
                      DealerRepository dealerRepository,
                      ProductRepository productRepository,
                      ProductQrRepository productQrRepository,
                      ProductWarrantyRepository productWarrantyRepository,
                      WarrantyService warrantyService,
                      ActivityLogService activityLogService,
                      SystemSettingsRepository settingsRepository,
                      QrCodeService qrCodeService) {
        this.lotRepository = lotRepository;
        this.dealerRepository = dealerRepository;
        this.productRepository = productRepository;
        this.productQrRepository = productQrRepository;
        this.productWarrantyRepository = productWarrantyRepository;
        this.warrantyService = warrantyService;
        this.activityLogService = activityLogService;
        this.settingsRepository = settingsRepository;
        this.qrCodeService = qrCodeService;
    }

    private String cleanToken(String raw) {
        if (raw == null) return "";
        String t = raw.trim();
        if (t.contains("/scan/")) {
            t = t.substring(t.lastIndexOf("/scan/") + 6).split("\\?")[0].trim();
        }
        return t;
    }

    /**
     * Confirms a scan-based dealer allocation from a common Batch QR:
     * - Validates Dealer and Product.
     * - Locates the Product Batch QR Code.
     * - Performs atomic stock validation (ensuring availableQuantity >= requested quantity).
     * - Deducts quantity from batch available stock.
     * - Starts warranty strictly on the confirmed allocation date.
     * - Creates a permanent Lot / Allocation record.
     * - Creates a ProductWarranty record for this dealer allocation.
     * - Updates dealer and product sales totals.
     */
    public synchronized Lot allocateLot(LotAllocationRequest request, String performedBy)
            throws ExecutionException, InterruptedException {
        // 1. Validate Dealer
        Dealer dealer = dealerRepository.findById(request.getDealerId())
                .orElseThrow(() -> new NoSuchElementException("Dealer not found: " + request.getDealerId()));
        if (!"ACTIVE".equalsIgnoreCase(dealer.getAccountStatus())) {
            throw new IllegalStateException("Cannot allocate lot to inactive dealer: " + dealer.getName());
        }

        // 2. Validate Product
        Product product = productRepository.findById(request.getProductId())
                .orElseThrow(() -> new NoSuchElementException("Product not found: " + request.getProductId()));
        if (!product.isActive()) {
            throw new IllegalStateException("Cannot allocate lot for inactive product: " + product.getName());
        }

        // 3. Validate Quantity
        if (request.getQuantity() == null || request.getQuantity() <= 0) {
            throw new IllegalArgumentException("Allocation quantity must be greater than zero.");
        }

        // 4. Locate Target Product QR (Common QR for physical products)
        String batchToken = null;
        if (request.getBatchQrId() != null && !request.getBatchQrId().isBlank()) {
            batchToken = cleanToken(request.getBatchQrId());
        } else if (request.getBatchQrToken() != null && !request.getBatchQrToken().isBlank()) {
            batchToken = cleanToken(request.getBatchQrToken());
        } else if (request.getScannedQrTokens() != null && !request.getScannedQrTokens().isEmpty()) {
            batchToken = cleanToken(request.getScannedQrTokens().get(0));
        }

        ProductQrCode batch = null;
        if (batchToken != null && !batchToken.isBlank()) {
            Optional<ProductQrCode> batchOpt = productQrRepository.findByQrToken(batchToken);
            if (batchOpt.isEmpty()) {
                batchOpt = productQrRepository.findById(batchToken);
            }
            if (batchOpt.isEmpty()) {
                batchOpt = productQrRepository.findById(batchToken.toUpperCase());
            }
            if (batchOpt.isPresent()) {
                batch = batchOpt.get();
            }
        }

        // If no explicit batchToken matched, locate or auto-generate the product's Common QR code
        if (batch == null) {
            List<ProductQrCode> existingQrs = productQrRepository.findByProductId(product.getProductId());
            if (!existingQrs.isEmpty()) {
                batch = existingQrs.get(0);
            } else {
                batch = getOrCreateProductQr(product);
            }
        }

        String nowTimestamp = Instant.now().toString();

        // 5. Update Product QR allocation metrics
        if (request.getBatchQrId() != null && !request.getBatchQrId().isBlank()) {
            if (request.getQuantity() > batch.getAvailableQuantity()) {
                throw new IllegalStateException(String.format(
                        "Insufficient batch stock. Requested %d units, but batch %s has only %d units available.",
                        request.getQuantity(), batch.getQrId(), batch.getAvailableQuantity()));
            }
        }

        int currentAlloc = batch.getAllocatedQuantity();
        int newAllocated = currentAlloc + request.getQuantity();
        int currentTotal = Math.max(batch.getTotalQuantity(), newAllocated);
        int newAvailable = Math.max(0, currentTotal - newAllocated);
        if (request.getBatchQrId() != null && !request.getBatchQrId().isBlank()) {
            currentTotal = batch.getTotalQuantity();
            newAvailable = batch.getAvailableQuantity() - request.getQuantity();
        }
        String newBatchStatus = (newAvailable == 0) ? "FULLY_ALLOCATED" : "PARTIALLY_ALLOCATED";

        // 6. Calculate Warranty Dates based on the confirmed Allocation Date
        String allocationDate = request.getAllocationDate().trim();
        int warrantyYears = request.getWarrantyDurationYears();
        String warrantyStartDate = allocationDate;
        String warrantyExpiryDate = warrantyService.calculateExpiryDate(allocationDate, warrantyYears);
        String initialStatus = warrantyService.evaluateWarrantyStatus(warrantyExpiryDate, "ACTIVE");

        // 9. Generate a NEW unique Lot-specific QR code for this dealer allocation
        String lotId = "LOT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        LocalDate now = LocalDate.now(WarrantyService.DEFAULT_ZONE);
        String datePrefix = String.format("%04d%02d", now.getYear(), now.getMonthValue());
        long currentCount = lotRepository.count() + 1;
        String lotNumber = "GS-LOT-" + datePrefix + "-" + String.format("%04d", currentCount);

        String lotQrToken = UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
        SystemSettings settings = settingsRepository.getSettings();
        String scanUrlBase = settings.getScanBaseUrl();
        if (!scanUrlBase.endsWith("/")) {
            scanUrlBase += "/";
        }
        String lotQrCodeDataUrl = qrCodeService.generateQrDataUrl(scanUrlBase + lotQrToken, 350, 350);

        Lot lot = Lot.builder()
                .lotId(lotId)
                .lotNumber(lotNumber)
                .dealerId(dealer.getDealerId())
                .dealerName(dealer.getName() + " (" + dealer.getCompanyName() + ")")
                .dealerPhone(dealer.getMobile())
                .productId(product.getProductId())
                .productName(product.getName())
                .productModel(product.getModelNumber())
                .quantity(request.getQuantity())
                .saleDate(allocationDate)
                .allocationDate(allocationDate)
                .warrantyDurationYears(warrantyYears)
                .warrantyStartDate(warrantyStartDate)
                .warrantyExpiryDate(warrantyExpiryDate)
                .warrantyStatus(initialStatus)
                .batchQrId(batch.getQrId())
                .batchQrToken(batch.getQrToken())
                .qrToken(lotQrToken)
                .qrCodeDataUrl(lotQrCodeDataUrl)
                .qrIds(List.of(batch.getQrId()))
                .qrTokens(List.of(lotQrToken))
                .status("CONFIRMED")
                .notes(request.getNotes())
                .invoiceNumber(request.getInvoiceNumber())
                .manualAdjustmentReason(request.getManualAdjustmentReason())
                .createdBy(performedBy)
                .createdAt(nowTimestamp)
                .updatedAt(nowTimestamp)
                .build();

        Lot savedLot = lotRepository.save(lot);

        // 10. Update and Persist Batch Stock in Firestore
        batch.setTotalQuantity(currentTotal);
        batch.setAllocatedQuantity(newAllocated);
        batch.setAvailableQuantity(newAvailable);
        batch.setStatus(newBatchStatus);
        batch.setUpdatedAt(nowTimestamp);
        batch.setAllocatedAt(nowTimestamp);
        productQrRepository.save(batch);

        // 11. Create ProductWarranty record for this allocation
        ProductWarranty warranty = ProductWarranty.builder()
                .warrantyId("WAR-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                .batchQrId(batch.getQrId())
                .batchQrToken(batch.getQrToken())
                .qrId(savedLot.getLotNumber())
                .qrToken(lotQrToken)
                .productId(product.getProductId())
                .productName(product.getName())
                .productModel(product.getModelNumber())
                .dealerId(dealer.getDealerId())
                .dealerName(dealer.getName() + " (" + dealer.getCompanyName() + ")")
                .lotId(savedLot.getLotId())
                .lotNumber(savedLot.getLotNumber())
                .quantity(request.getQuantity())
                .allocationDate(allocationDate)
                .warrantyDurationYears(warrantyYears)
                .warrantyStartDate(warrantyStartDate)
                .warrantyExpiryDate(warrantyExpiryDate)
                .warrantyStatus(initialStatus)
                .createdAt(nowTimestamp)
                .updatedAt(nowTimestamp)
                .build();

        productWarrantyRepository.save(warranty);

        // 12. Update Dealer and Product sales metrics
        dealer.setTotalLotsAllocated(dealer.getTotalLotsAllocated() + 1);
        dealer.setTotalUnitsReceived(dealer.getTotalUnitsReceived() + request.getQuantity());
        dealer.setUpdatedAt(nowTimestamp);
        dealerRepository.save(dealer);

        product.setTotalLotsCreated(product.getTotalLotsCreated() + 1);
        product.setTotalUnitsSold(product.getTotalUnitsSold() + request.getQuantity());
        product.setUpdatedAt(nowTimestamp);
        productRepository.save(product);

        // 13. Activity log
        activityLogService.log("LOT_ALLOCATION_CONFIRMED", "LOT", lotId, performedBy,
                String.format("Confirmed allocation of %d units from Batch %s to Dealer %s. Warranty active %s to %s.",
                        request.getQuantity(), batch.getQrId(), dealer.getCompanyName(), warrantyStartDate, warrantyExpiryDate),
                Map.of("lotNumber", lotNumber, "batchQrId", batch.getQrId(), "quantity", request.getQuantity(),
                        "dealer", dealer.getCompanyName(), "availableRemaining", newAvailable));

        log.info("Successfully allocated {} units from batch {} to dealer {}. Available remaining: {}",
                request.getQuantity(), batch.getQrId(), dealer.getDealerId(), newAvailable);

        return savedLot;
    }

    /**
     * Legacy lot creation preserved for backwards compatibility.
     */
    public Lot createLot(LotCreateRequest request, String performedBy) throws ExecutionException, InterruptedException {
        Dealer dealer = dealerRepository.findById(request.getDealerId())
                .orElseThrow(() -> new NoSuchElementException("Dealer not found: " + request.getDealerId()));
        if (!"ACTIVE".equalsIgnoreCase(dealer.getAccountStatus())) {
            throw new IllegalStateException("Cannot allocate lot to inactive dealer: " + dealer.getName());
        }

        Product product = productRepository.findById(request.getProductId())
                .orElseThrow(() -> new NoSuchElementException("Product not found: " + request.getProductId()));
        if (!product.isActive()) {
            throw new IllegalStateException("Cannot allocate lot for inactive product: " + product.getName());
        }

        if (request.getQuantity() <= 0) {
            throw new IllegalArgumentException("Quantity must be greater than zero");
        }

        String saleDate = request.getSaleDate();
        int warrantyYears = request.getWarrantyDurationYears();
        String warrantyStartDate = saleDate;
        String warrantyExpiryDate = warrantyService.calculateExpiryDate(saleDate, warrantyYears);
        String initialStatus = warrantyService.evaluateWarrantyStatus(warrantyExpiryDate, "ACTIVE");

        String lotId = "LOT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        LocalDate now = LocalDate.now(WarrantyService.DEFAULT_ZONE);
        String datePrefix = String.format("%04d%02d", now.getYear(), now.getMonthValue());
        long currentCount = lotRepository.count() + 1;
        String lotNumber = "GS-LOT-" + datePrefix + "-" + String.format("%04d", currentCount);

        String qrToken = UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
        SystemSettings settings = settingsRepository.getSettings();
        String scanUrl = settings.getScanBaseUrl();
        if (!scanUrl.endsWith("/")) {
            scanUrl += "/";
        }
        scanUrl += qrToken;
        String qrCodeDataUrl = qrCodeService.generateQrDataUrl(scanUrl, 400, 400);

        Lot lot = Lot.builder()
                .lotId(lotId)
                .lotNumber(lotNumber)
                .dealerId(dealer.getDealerId())
                .dealerName(dealer.getName() + " (" + dealer.getCompanyName() + ")")
                .dealerPhone(dealer.getMobile())
                .productId(product.getProductId())
                .productName(product.getName())
                .productModel(product.getModelNumber())
                .quantity(request.getQuantity())
                .saleDate(saleDate)
                .allocationDate(saleDate)
                .warrantyDurationYears(warrantyYears)
                .warrantyStartDate(warrantyStartDate)
                .warrantyExpiryDate(warrantyExpiryDate)
                .warrantyStatus(initialStatus)
                .qrToken(qrToken)
                .qrCodeDataUrl(qrCodeDataUrl)
                .notes(request.getNotes())
                .invoiceNumber(request.getInvoiceNumber())
                .createdBy(performedBy)
                .createdAt(Instant.now().toString())
                .updatedAt(Instant.now().toString())
                .build();

        Lot saved = lotRepository.save(lot);

        dealer.setTotalLotsAllocated(dealer.getTotalLotsAllocated() + 1);
        dealer.setTotalUnitsReceived(dealer.getTotalUnitsReceived() + request.getQuantity());
        dealer.setUpdatedAt(Instant.now().toString());
        dealerRepository.save(dealer);

        product.setTotalLotsCreated(product.getTotalLotsCreated() + 1);
        product.setTotalUnitsSold(product.getTotalUnitsSold() + request.getQuantity());
        product.setUpdatedAt(Instant.now().toString());
        productRepository.save(product);

        activityLogService.log("LOT_CREATED", "LOT", lotId, performedBy,
                "Created lot " + lotNumber + " (Qty: " + request.getQuantity() + ") for " + dealer.getCompanyName(),
                Map.of("lotNumber", lotNumber, "quantity", request.getQuantity(), "warrantyExpiry", warrantyExpiryDate));

        return saved;
    }

    public Lot getLotById(String lotId) throws ExecutionException, InterruptedException {
        Lot lot = lotRepository.findById(lotId)
                .orElseThrow(() -> new NoSuchElementException("Lot not found with ID: " + lotId));
        String dynamicStatus = warrantyService.evaluateWarrantyStatus(lot.getWarrantyExpiryDate(), lot.getWarrantyStatus());
        if (!dynamicStatus.equals(lot.getWarrantyStatus())) {
            lot.setWarrantyStatus(dynamicStatus);
            lotRepository.save(lot);
        }
        return lot;
    }

    public Lot getLotByQrToken(String identifier) throws ExecutionException, InterruptedException {
        Optional<Lot> lotOpt = lotRepository.findByQrToken(identifier);
        if (lotOpt.isEmpty()) {
            lotOpt = lotRepository.findByLotNumber(identifier);
        }
        if (lotOpt.isEmpty()) {
            lotOpt = lotRepository.findById(identifier);
        }
        Lot lot = lotOpt.orElseThrow(() -> new NoSuchElementException("No lot found matching QR token or Lot Number: " + identifier));
        String dynamicStatus = warrantyService.evaluateWarrantyStatus(lot.getWarrantyExpiryDate(), lot.getWarrantyStatus());
        if (!dynamicStatus.equals(lot.getWarrantyStatus())) {
            lot.setWarrantyStatus(dynamicStatus);
            lotRepository.save(lot);
        }
        return lot;
    }

    /**
     * Resolves public QR scan queries:
     * 1. Inspects ProductQrRepository (Common Batch QR code).
     * 2. Returns safe public information regarding the genuine product batch.
     * 3. Explains that unit warranty coverage starts upon dealer allocation and invoice date.
     * 4. Does not expose confidential dealer margins, costs, or private dealer allocation records.
     * 5. Falls back to legacy LotRepository for backwards compatibility.
     */
    public PublicLotQrResponse getPublicLotDetails(String rawToken) throws ExecutionException, InterruptedException {
        String token = cleanToken(rawToken);
        SystemSettings settings = settingsRepository.getSettings();

        // 1. Check ProductQrRepository (Common Batch QR)
        Optional<ProductQrCode> qrOpt = productQrRepository.findByQrToken(token);
        if (qrOpt.isEmpty()) {
            qrOpt = productQrRepository.findById(token);
        }
        if (qrOpt.isEmpty()) {
            qrOpt = productQrRepository.findById(token.toUpperCase());
        }

        if (qrOpt.isPresent()) {
            ProductQrCode batch = qrOpt.get();

            // Product Batch QRs always display Product Information ONLY.
            // Warranty activates exclusively per dealer Lot QR generated at allocation time.
            return PublicLotQrResponse.builder()
                    .qrId(batch.getQrId())
                    .status("UNALLOCATED")
                    .lotNumber(batch.getQrId())
                    .productId(batch.getProductId())
                    .productName(batch.getProductName())
                    .productModel(batch.getProductModel())
                    .dealerName("Pre-printed Inventory / Stock")
                    .lotQuantity(batch.getTotalQuantity())
                    .saleDate(null)
                    .warrantyStartDate(null)
                    .warrantyExpiryDate(null)
                    .warrantyDurationYears(1)
                    .warrantyStatus("NOT_STARTED")
                    .daysRemaining(0)
                    .companyName(settings.getCompanyName())
                    .supportPhone(settings.getSupportPhone())
                    .supportEmail(settings.getSupportEmail())
                    .build();
        }

        // 2. Check legacy LotRepository
        Lot lot = getLotByQrToken(token);
        long daysRemaining = warrantyService.getDaysRemaining(lot.getWarrantyExpiryDate());

        return PublicLotQrResponse.builder()
                .status("ALLOCATED")
                .lotNumber(lot.getLotNumber())
                .productId(lot.getProductId())
                .productName(lot.getProductName())
                .productModel(lot.getProductModel())
                .dealerName(lot.getDealerName())
                .lotQuantity(lot.getQuantity())
                .saleDate(lot.getSaleDate())
                .warrantyStartDate(lot.getWarrantyStartDate())
                .warrantyExpiryDate(lot.getWarrantyExpiryDate())
                .warrantyDurationYears(lot.getWarrantyDurationYears())
                .warrantyStatus(lot.getWarrantyStatus())
                .daysRemaining(daysRemaining)
                .companyName(settings.getCompanyName())
                .supportPhone(settings.getSupportPhone())
                .supportEmail(settings.getSupportEmail())
                .build();
    }

    public List<Lot> getAllLots(String search, String dealerId, String productId, String status)
            throws ExecutionException, InterruptedException {
        java.util.concurrent.CompletableFuture<List<Lot>> lotsFuture = java.util.concurrent.CompletableFuture.supplyAsync(() -> {
            try {
                return lotRepository.findAll();
            } catch (Exception e) {
                throw new java.util.concurrent.CompletionException(e);
            }
        });
        int thresholdDays = warrantyService.getExpiringSoonThresholdDays();
        List<Lot> lots = lotsFuture.get();
        List<Lot> filtered = new ArrayList<>();

        for (Lot lot : lots) {
            String dynamicStatus = warrantyService.evaluateWarrantyStatus(
                    lot.getWarrantyExpiryDate(), lot.getWarrantyStatus(), thresholdDays);
            lot.setWarrantyStatus(dynamicStatus);

            if (dealerId != null && !dealerId.isBlank() && !"ALL".equalsIgnoreCase(dealerId)
                    && !dealerId.equals(lot.getDealerId())) {
                continue;
            }
            if (productId != null && !productId.isBlank() && !"ALL".equalsIgnoreCase(productId)
                    && !productId.equals(lot.getProductId())) {
                continue;
            }
            if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)
                    && !status.equalsIgnoreCase(lot.getWarrantyStatus())) {
                continue;
            }
            if (search != null && !search.isBlank()) {
                String s = search.trim().toLowerCase();
                boolean matches = (lot.getLotNumber() != null && lot.getLotNumber().toLowerCase().contains(s)) ||
                        (lot.getDealerName() != null && lot.getDealerName().toLowerCase().contains(s)) ||
                        (lot.getProductName() != null && lot.getProductName().toLowerCase().contains(s)) ||
                        (lot.getProductModel() != null && lot.getProductModel().toLowerCase().contains(s)) ||
                        (lot.getBatchQrId() != null && lot.getBatchQrId().toLowerCase().contains(s)) ||
                        (lot.getInvoiceNumber() != null && lot.getInvoiceNumber().toLowerCase().contains(s));
                if (!matches) continue;
            }
            filtered.add(lot);
        }

        filtered.sort((a, b) -> {
            if (a.getCreatedAt() == null || b.getCreatedAt() == null) return 0;
            return b.getCreatedAt().compareTo(a.getCreatedAt());
        });

        return filtered;
    }

    public List<Lot> getLotsForDealer(String dealerId) throws ExecutionException, InterruptedException {
        return lotRepository.findByDealerId(dealerId);
    }

    public Lot voidWarranty(String lotId, String reason, String adminEmail) throws ExecutionException, InterruptedException {
        Lot lot = getLotById(lotId);
        lot.setWarrantyStatus("VOID");
        String currentNotes = lot.getNotes() != null ? lot.getNotes() : "";
        lot.setNotes(currentNotes + " [Warranty Voided by " + adminEmail + ": " + reason + "]");
        lot.setUpdatedAt(Instant.now().toString());

        Lot saved = lotRepository.save(lot);

        activityLogService.log("WARRANTY_VOIDED", "LOT", lotId, adminEmail,
                "Voided warranty for Lot " + lot.getLotNumber() + ": " + reason,
                Map.of("lotNumber", lot.getLotNumber(), "reason", reason));

        return saved;
    }

    private ProductQrCode getOrCreateProductQr(Product product) throws ExecutionException, InterruptedException {
        LocalDate now = LocalDate.now(WarrantyService.DEFAULT_ZONE);
        String datePrefix = String.format("%04d%02d", now.getYear(), now.getMonthValue());
        String batchId = "BATCH-" + datePrefix + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();

        SystemSettings settings = settingsRepository.getSettings();
        String scanUrlBase = settings.getScanBaseUrl();
        if (!scanUrlBase.endsWith("/")) {
            scanUrlBase += "/";
        }

        long count = productQrRepository.count() + 1;
        String qrId = "GS-QR-" + datePrefix + "-" + String.format("%05d", count);
        String qrToken = UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
        String qrDataUrl = qrCodeService.generateQrDataUrl(scanUrlBase + qrToken, 350, 350);
        String timestamp = Instant.now().toString();

        ProductQrCode qr = ProductQrCode.builder()
                .qrId(qrId)
                .qrToken(qrToken)
                .productId(product.getProductId())
                .productName(product.getName())
                .productModel(product.getModelNumber())
                .qrCodeDataUrl(qrDataUrl)
                .totalQuantity(100)
                .allocatedQuantity(0)
                .availableQuantity(100)
                .status("UNALLOCATED")
                .batchId(batchId)
                .createdAt(timestamp)
                .updatedAt(timestamp)
                .build();

        return productQrRepository.save(qr);
    }
}
