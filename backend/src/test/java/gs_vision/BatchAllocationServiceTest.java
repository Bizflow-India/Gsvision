package gs_vision;

import gs_vision.dto.request.LotAllocationRequest;
import gs_vision.dto.request.QrGenerateRequest;
import gs_vision.model.*;
import gs_vision.repository.*;
import gs_vision.service.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.util.List;
import java.util.Optional;
import java.util.concurrent.ExecutionException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

class BatchAllocationServiceTest {

    private QrInventoryService qrInventoryService;
    private LotService lotService;
    private WarrantyService warrantyService;

    private ProductQrRepository productQrRepository;
    private LotRepository lotRepository;
    private DealerRepository dealerRepository;
    private ProductRepository productRepository;
    private ProductWarrantyRepository productWarrantyRepository;
    private SystemSettingsRepository settingsRepository;
    private QrCodeService qrCodeService;
    private ActivityLogService activityLogService;

    @BeforeEach
    void setUp() throws ExecutionException, InterruptedException {
        productQrRepository = Mockito.mock(ProductQrRepository.class);
        lotRepository = Mockito.mock(LotRepository.class);
        dealerRepository = Mockito.mock(DealerRepository.class);
        productRepository = Mockito.mock(ProductRepository.class);
        productWarrantyRepository = Mockito.mock(ProductWarrantyRepository.class);
        settingsRepository = Mockito.mock(SystemSettingsRepository.class);
        qrCodeService = Mockito.mock(QrCodeService.class);
        activityLogService = Mockito.mock(ActivityLogService.class);
        warrantyService = new WarrantyService(settingsRepository);

        when(qrCodeService.generateQrDataUrl(anyString(), anyInt(), anyInt()))
                .thenReturn("data:image/png;base64,mockQrCodeDataUrl");
        when(qrCodeService.generateQrDataUrl(anyString()))
                .thenReturn("data:image/png;base64,mockQrCodeDataUrl");

        SystemSettings settings = SystemSettings.builder()
                .scanBaseUrl("http://localhost:5173/scan/")
                .companyName("GS Vision")
                .supportPhone("+91 9876543210")
                .supportEmail("support@gsvision.in")
                .build();
        when(settingsRepository.getSettings()).thenReturn(settings);

        Product mockProduct = Product.builder()
                .productId("GS3vs001")
                .name("Gs vision I3")
                .modelNumber("GS3vs001")
                .category("CCTV_CAMERAS")
                .active(true)
                .build();
        when(productRepository.findById("GS3vs001")).thenReturn(Optional.of(mockProduct));

        Dealer dealer1 = Dealer.builder()
                .dealerId("DEALER-001")
                .name("Dealer 1")
                .companyName("Om Sai Enterprises")
                .mobile("9876543210")
                .accountStatus("ACTIVE")
                .build();
        when(dealerRepository.findById("DEALER-001")).thenReturn(Optional.of(dealer1));

        Dealer dealer2 = Dealer.builder()
                .dealerId("DEALER-002")
                .name("Dealer 2")
                .companyName("Shree CCTV Solutions")
                .mobile("9123456789")
                .accountStatus("ACTIVE")
                .build();
        when(dealerRepository.findById("DEALER-002")).thenReturn(Optional.of(dealer2));

        when(lotRepository.save(any(Lot.class))).thenAnswer(invocation -> invocation.getArgument(0));

        qrInventoryService = new QrInventoryService(
                productQrRepository,
                productRepository,
                qrCodeService,
                settingsRepository,
                activityLogService
        );

        lotService = new LotService(
                lotRepository,
                dealerRepository,
                productRepository,
                productQrRepository,
                productWarrantyRepository,
                warrantyService,
                activityLogService,
                settingsRepository,
                qrCodeService
        );
    }

    @Test
    void testEndToEndCommonBatchQrWorkflow() throws ExecutionException, InterruptedException {
        // =========================================================================
        // Step 1 & 2: Generate one batch of 100 units for product GS3vs001
        // Verify only ONE unique QR code is generated.
        // =========================================================================
        QrGenerateRequest genRequest = QrGenerateRequest.builder()
                .productId("GS3vs001")
                .quantity(100)
                .batchNotes("Factory Production Run #1")
                .build();

        when(productQrRepository.count()).thenReturn(0L);

        List<ProductQrCode> generated = qrInventoryService.generateBulkQrs(genRequest, "admin@gsvision.in");
        assertEquals(1, generated.size(), "Only ONE QR code must be generated for the 100-unit batch");

        ProductQrCode batch = generated.get(0);
        assertEquals(100, batch.getTotalQuantity(), "Batch total quantity must be 100");
        assertEquals(0, batch.getAllocatedQuantity(), "Allocated quantity must start at 0");
        assertEquals(100, batch.getAvailableQuantity(), "Available quantity must start at 100");
        assertEquals("UNALLOCATED", batch.getStatus());
        assertNull(batch.getWarrantyStartDate(), "Warranty must NOT start during QR generation");

        // Mock repository returning this batch for allocations
        when(productQrRepository.findByQrToken(batch.getQrToken())).thenReturn(Optional.of(batch));
        when(productQrRepository.findById(batch.getQrId())).thenReturn(Optional.of(batch));

        // =========================================================================
        // Step 3 & 4: Allocate 10 units to Dealer 1 on 28-11-2026
        // =========================================================================
        LotAllocationRequest alloc1Request = LotAllocationRequest.builder()
                .dealerId("DEALER-001")
                .productId("GS3vs001")
                .batchQrId(batch.getQrId())
                .quantity(10)
                .warrantyDurationYears(1)
                .allocationDate("2026-11-28")
                .scannedCount(10)
                .build();

        Lot lot1 = lotService.allocateLot(alloc1Request, "admin@gsvision.in");

        assertNotNull(lot1);
        assertEquals(10, lot1.getQuantity());
        assertEquals("2026-11-28", lot1.getAllocationDate());
        assertEquals("2026-11-28", lot1.getWarrantyStartDate());
        assertEquals("2027-11-27", lot1.getWarrantyExpiryDate(), "Formula: 2026-11-28 + 1 year - 1 day = 2027-11-27");
        assertEquals("CONFIRMED", lot1.getStatus());

        // Step 4: Verify available stock = 90, allocated = 10
        assertEquals(10, batch.getAllocatedQuantity(), "Batch allocated quantity must now be 10");
        assertEquals(90, batch.getAvailableQuantity(), "Batch available quantity must now be 90");
        assertEquals("PARTIALLY_ALLOCATED", batch.getStatus());

        // =========================================================================
        // Step 6, 7 & 8: Allocate 30 units to Dealer 2 on 29-11-2026 using the SAME QR
        // =========================================================================
        LotAllocationRequest alloc2Request = LotAllocationRequest.builder()
                .dealerId("DEALER-002")
                .productId("GS3vs001")
                .batchQrId(batch.getQrId()) // SAME batch QR!
                .quantity(30)
                .warrantyDurationYears(1)
                .allocationDate("2026-11-29")
                .scannedCount(30)
                .build();

        Lot lot2 = lotService.allocateLot(alloc2Request, "admin@gsvision.in");

        assertNotNull(lot2);
        assertNotEquals(lot1.getLotId(), lot2.getLotId(), "Each allocation must have its own separate record and ID");
        assertEquals(30, lot2.getQuantity());
        assertEquals("2026-11-29", lot2.getAllocationDate());
        assertEquals("2026-11-29", lot2.getWarrantyStartDate());
        assertEquals("2027-11-28", lot2.getWarrantyExpiryDate(), "Formula: 2026-11-29 + 1 year - 1 day = 2027-11-28");

        // Step 7: Verify available stock = 60, allocated = 40
        assertEquals(40, batch.getAllocatedQuantity(), "Batch allocated quantity must now be 40");
        assertEquals(60, batch.getAvailableQuantity(), "Batch available quantity must now be 60");
        assertEquals("PARTIALLY_ALLOCATED", batch.getStatus());

        // Step 9: Verify Dealer 1 warranty dates remain unchanged and each lot has its own unique QR!
        assertEquals("2026-11-28", lot1.getWarrantyStartDate(), "Dealer 1 warranty start date MUST remain unchanged");
        assertEquals("2027-11-27", lot1.getWarrantyExpiryDate(), "Dealer 1 warranty expiry date MUST remain unchanged");
        assertNotEquals(batch.getQrToken(), lot1.getQrToken(), "Lot 1 must get its own unique QR token separate from batch QR");
        assertNotEquals(batch.getQrToken(), lot2.getQrToken(), "Lot 2 must get its own unique QR token separate from batch QR");
        assertNotEquals(lot1.getQrToken(), lot2.getQrToken(), "Lot 1 and Lot 2 must have distinct QR tokens");

        // Verify scanning the 100-unit Batch QR ALWAYS shows product info only (warranty NOT_STARTED)
        gs_vision.dto.response.PublicLotQrResponse batchPublic = lotService.getPublicLotDetails(batch.getQrToken());
        assertEquals("NOT_STARTED", batchPublic.getWarrantyStatus(), "Batch QR must never activate warranty globally");
        assertEquals("UNALLOCATED", batchPublic.getStatus());

        // Verify scanning Lot 1's QR shows Lot 1's active warranty (2026-11-28 -> 2027-11-27)
        when(lotRepository.findByQrToken(lot1.getQrToken())).thenReturn(Optional.of(lot1));
        gs_vision.dto.response.PublicLotQrResponse lot1Public = lotService.getPublicLotDetails(lot1.getQrToken());
        assertEquals("ACTIVE", lot1Public.getWarrantyStatus());
        assertEquals("2026-11-28", lot1Public.getWarrantyStartDate());
        assertEquals("2027-11-27", lot1Public.getWarrantyExpiryDate());
        assertEquals(10, lot1Public.getLotQuantity());

        // Verify scanning Lot 2's QR shows Lot 2's active warranty (2026-11-29 -> 2027-11-28)
        when(lotRepository.findByQrToken(lot2.getQrToken())).thenReturn(Optional.of(lot2));
        gs_vision.dto.response.PublicLotQrResponse lot2Public = lotService.getPublicLotDetails(lot2.getQrToken());
        assertEquals("ACTIVE", lot2Public.getWarrantyStatus());
        assertEquals("2026-11-29", lot2Public.getWarrantyStartDate());
        assertEquals("2027-11-28", lot2Public.getWarrantyExpiryDate());
        assertEquals(30, lot2Public.getLotQuantity());

        // =========================================================================
        // Step 11: Attempt allocation of 61 units (must be rejected because only 60 remain)
        // =========================================================================
        LotAllocationRequest alloc3OverRequest = LotAllocationRequest.builder()
                .dealerId("DEALER-001")
                .productId("GS3vs001")
                .batchQrId(batch.getQrId())
                .quantity(61) // 61 requested, but only 60 available!
                .warrantyDurationYears(1)
                .allocationDate("2026-11-30")
                .build();

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> {
            lotService.allocateLot(alloc3OverRequest, "admin@gsvision.in");
        });
        assertTrue(ex.getMessage().contains("Insufficient batch stock"), "Must reject allocation exceeding available batch quantity");

        // Stock balances must NOT have changed on rejected allocation
        assertEquals(60, batch.getAvailableQuantity(), "Available quantity must remain 60 after rejected allocation");
        assertEquals(40, batch.getAllocatedQuantity(), "Allocated quantity must remain 40 after rejected allocation");
    }
}
