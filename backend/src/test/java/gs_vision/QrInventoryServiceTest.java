package gs_vision;

import gs_vision.dto.request.QrGenerateRequest;
import gs_vision.dto.request.QrScanValidateRequest;
import gs_vision.dto.response.ProductInventorySummaryDto;
import gs_vision.model.Product;
import gs_vision.model.ProductQrCode;
import gs_vision.repository.ProductQrRepository;
import gs_vision.repository.ProductRepository;
import gs_vision.repository.SystemSettingsRepository;
import gs_vision.service.ActivityLogService;
import gs_vision.service.QrCodeService;
import gs_vision.service.QrInventoryService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ExecutionException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

class QrInventoryServiceTest {

    private QrInventoryService qrInventoryService;
    private ProductQrRepository productQrRepository;
    private ProductRepository productRepository;
    private SystemSettingsRepository settingsRepository;
    private QrCodeService qrCodeService;
    private ActivityLogService activityLogService;

    @BeforeEach
    void setUp() throws ExecutionException, InterruptedException {
        productQrRepository = Mockito.mock(ProductQrRepository.class);
        productRepository = Mockito.mock(ProductRepository.class);
        settingsRepository = Mockito.mock(SystemSettingsRepository.class);
        qrCodeService = Mockito.mock(QrCodeService.class);
        activityLogService = Mockito.mock(ActivityLogService.class);

        when(qrCodeService.generateQrDataUrl(anyString(), anyInt(), anyInt()))
                .thenReturn("data:image/png;base64,mockQrCodeDataUrl");
        when(qrCodeService.generateQrDataUrl(anyString()))
                .thenReturn("data:image/png;base64,mockQrCodeDataUrl");

        gs_vision.model.SystemSettings settings = gs_vision.model.SystemSettings.builder()
                .scanBaseUrl("http://localhost:5173/scan/")
                .build();
        when(settingsRepository.getSettings()).thenReturn(settings);

        Product mockProduct = Product.builder()
                .productId("PROD-001")
                .name("4K Ultra HD Dome Camera")
                .modelNumber("GS-D4K-PRO")
                .category("DOME_CAMERA")
                .build();
        when(productRepository.findById("PROD-001")).thenReturn(Optional.of(mockProduct));

        qrInventoryService = new QrInventoryService(
                productQrRepository,
                productRepository,
                qrCodeService,
                settingsRepository,
                activityLogService
        );
    }

    @Test
    void testBatchQrGenerationCreatesOneCommonQrCodeForEntireBatch() throws ExecutionException, InterruptedException {
        // Business Rule: For 1 product batch of 100 units, generate ONLY ONE unique QR code.
        QrGenerateRequest request = QrGenerateRequest.builder()
                .productId("PROD-001")
                .quantity(100)
                .batchNotes("Warehouse Batch 100 Cameras")
                .build();

        when(productQrRepository.count()).thenReturn(10L);

        List<ProductQrCode> generated = qrInventoryService.generateBulkQrs(request, "admin@gsvision.in");

        assertNotNull(generated);
        assertEquals(1, generated.size(), "Must generate exactly ONE common QR code for the entire 100-unit batch");

        ProductQrCode batchQr = generated.get(0);
        assertEquals("UNALLOCATED", batchQr.getStatus(), "Initial status MUST be UNALLOCATED");
        assertEquals("PROD-001", batchQr.getProductId());
        assertEquals("GS-D4K-PRO", batchQr.getProductModel());
        assertEquals(100, batchQr.getTotalQuantity(), "Total batch quantity must be 100");
        assertEquals(0, batchQr.getAllocatedQuantity(), "Allocated quantity must start at 0");
        assertEquals(100, batchQr.getAvailableQuantity(), "Available quantity must start at 100");
        assertTrue(batchQr.getQrId().startsWith("GS-QR-"));
        assertNotNull(batchQr.getQrToken());
        assertNull(batchQr.getDealerId(), "Dealer must not be assigned during QR generation");
        assertNull(batchQr.getWarrantyStartDate(), "Warranty must NOT start during generation");

        verify(productQrRepository, times(1)).save(any(ProductQrCode.class));
        verify(activityLogService, times(1)).log(eq("QR_INVENTORY_GENERATE"), any(), any(), any(), any(), any());
    }

    @Test
    void testValidateScanUnallocatedMatchingBatch() throws ExecutionException, InterruptedException {
        ProductQrCode batch = ProductQrCode.builder()
                .qrId("GS-QR-202611-00001")
                .qrToken("batch-token-uuid-1")
                .productId("PROD-001")
                .productModel("GS-D4K-PRO")
                .productName("4K Ultra HD Dome Camera")
                .totalQuantity(100)
                .allocatedQuantity(0)
                .availableQuantity(100)
                .status("UNALLOCATED")
                .build();

        when(productQrRepository.findByQrToken("batch-token-uuid-1")).thenReturn(Optional.of(batch));

        QrScanValidateRequest request = QrScanValidateRequest.builder()
                .qrToken("batch-token-uuid-1")
                .expectedProductId("PROD-001")
                .build();

        Map<String, Object> result = qrInventoryService.validateScan(request);

        assertTrue((Boolean) result.get("valid"));
        assertEquals(batch, result.get("qrCode"));
        assertEquals(100, result.get("availableQuantity"));
    }

    @Test
    void testValidateScanProductMismatch() throws ExecutionException, InterruptedException {
        ProductQrCode batch = ProductQrCode.builder()
                .qrId("GS-QR-202611-00002")
                .qrToken("different-prod-token")
                .productId("PROD-002")
                .productModel("GS-B2K-OUTDOOR")
                .productName("2K Bullet Camera")
                .totalQuantity(50)
                .allocatedQuantity(0)
                .availableQuantity(50)
                .status("UNALLOCATED")
                .build();

        when(productQrRepository.findByQrToken("different-prod-token")).thenReturn(Optional.of(batch));

        QrScanValidateRequest request = QrScanValidateRequest.builder()
                .qrToken("different-prod-token")
                .expectedProductId("PROD-001")
                .build();

        Map<String, Object> result = qrInventoryService.validateScan(request);

        assertFalse((Boolean) result.get("valid"));
        assertTrue(((String) result.get("error")).contains("Product mismatch"));
    }

    @Test
    void testValidateScanRejectsFullyAllocatedBatch() throws ExecutionException, InterruptedException {
        ProductQrCode batch = ProductQrCode.builder()
                .qrId("GS-QR-202611-00003")
                .qrToken("full-batch-token")
                .productId("PROD-001")
                .productModel("GS-D4K-PRO")
                .productName("4K Ultra HD Dome Camera")
                .totalQuantity(100)
                .allocatedQuantity(100)
                .availableQuantity(0)
                .status("ALLOCATED")
                .build();

        when(productQrRepository.findByQrToken("full-batch-token")).thenReturn(Optional.of(batch));

        QrScanValidateRequest request = QrScanValidateRequest.builder()
                .qrToken("full-batch-token")
                .expectedProductId("PROD-001")
                .build();

        Map<String, Object> result = qrInventoryService.validateScan(request);

        assertFalse((Boolean) result.get("valid"));
        assertTrue(((String) result.get("error")).contains("fully allocated"));
    }

    @Test
    void testGetInventoryByProductConsolidatesPerProductType() throws ExecutionException, InterruptedException {
        // Given 3 products
        Product p1 = Product.builder().productId("PROD-1").name("Gs vision l3").modelNumber("GS3vs001").build();
        Product p2 = Product.builder().productId("PROD-2").name("Bullet Cam 2").modelNumber("GS4vs002").build();
        Product p3 = Product.builder().productId("PROD-3").name("PTZ Camera").modelNumber("GS5vs003").build();

        when(productRepository.findAll()).thenReturn(List.of(p1, p2, p3));

        // Multiple batches and allocations for PROD-1 (100 total, 40 allocated, 60 available)
        ProductQrCode b1 = ProductQrCode.builder()
                .qrId("GS-QR-202611-00001")
                .qrToken("token-p1")
                .productId("PROD-1")
                .productModel("GS3vs001")
                .productName("Gs vision l3")
                .totalQuantity(100)
                .allocatedQuantity(40)
                .availableQuantity(60)
                .status("PARTIALLY_ALLOCATED")
                .build();

        // 1 batch for PROD-2 (200 total, 0 allocated, 200 available)
        ProductQrCode b2 = ProductQrCode.builder()
                .qrId("GS-QR-202611-00002")
                .qrToken("token-p2")
                .productId("PROD-2")
                .productModel("GS4vs002")
                .productName("Bullet Cam 2")
                .totalQuantity(200)
                .allocatedQuantity(0)
                .availableQuantity(200)
                .status("UNALLOCATED")
                .build();

        // PROD-3 has NO batches generated yet
        when(productQrRepository.findAll(isNull(), isNull(), isNull(), anyInt()))
                .thenReturn(List.of(b1, b2));

        List<ProductInventorySummaryDto> summaries = qrInventoryService.getInventoryByProduct(null, null);

        assertNotNull(summaries);
        assertEquals(3, summaries.size(), "Must return exactly 3 consolidated rows, one for each product type");

        // PROD-1 assertions
        ProductInventorySummaryDto s1 = summaries.stream().filter(s -> s.getProductId().equals("PROD-1")).findFirst().orElseThrow();
        assertEquals("GS3vs001", s1.getProductModel());
        assertEquals("GS-QR-202611-00001", s1.getCommonQrId());
        assertEquals(100, s1.getTotalQuantity());
        assertEquals(40, s1.getAllocatedQuantity());
        assertEquals(60, s1.getAvailableQuantity());
        assertEquals(40.0, s1.getAllocationPercentage());
        assertEquals("PARTIALLY_ALLOCATED", s1.getStatus());

        // PROD-2 assertions
        ProductInventorySummaryDto s2 = summaries.stream().filter(s -> s.getProductId().equals("PROD-2")).findFirst().orElseThrow();
        assertEquals("GS4vs002", s2.getProductModel());
        assertEquals(200, s2.getTotalQuantity());
        assertEquals(0, s2.getAllocatedQuantity());
        assertEquals(200, s2.getAvailableQuantity());
        assertEquals(0.0, s2.getAllocationPercentage());
        assertEquals("UNALLOCATED", s2.getStatus());

        // PROD-3 assertions (Not generated yet)
        ProductInventorySummaryDto s3 = summaries.stream().filter(s -> s.getProductId().equals("PROD-3")).findFirst().orElseThrow();
        assertEquals("GS5vs003", s3.getProductModel());
        assertEquals(0, s3.getTotalQuantity());
        assertEquals(0, s3.getAllocatedQuantity());
        assertEquals(0, s3.getAvailableQuantity());
        assertEquals("NOT_GENERATED", s3.getStatus());
    }
}
