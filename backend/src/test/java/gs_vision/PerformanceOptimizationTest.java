package gs_vision;

import com.google.api.core.ApiFuture;
import com.google.cloud.firestore.CollectionReference;
import com.google.cloud.firestore.DocumentReference;
import com.google.cloud.firestore.DocumentSnapshot;
import com.google.cloud.firestore.Firestore;
import gs_vision.dto.response.DashboardStatsResponse;
import gs_vision.model.*;
import gs_vision.repository.*;
import gs_vision.service.*;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutionException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PerformanceOptimizationTest {

    @Test
    @SuppressWarnings("unchecked")
    void warrantyService_thresholdOverloadEliminatesNPlusOneFirestoreReadsWithoutCaching() throws Exception {
        Firestore firestore = Mockito.mock(Firestore.class);
        CollectionReference collection = Mockito.mock(CollectionReference.class);
        DocumentReference docRef = Mockito.mock(DocumentReference.class);
        ApiFuture<DocumentSnapshot> future = Mockito.mock(ApiFuture.class);
        DocumentSnapshot snapshot = Mockito.mock(DocumentSnapshot.class);

        SystemSettings stored = SystemSettings.builder()
                .expiringSoonThresholdDays(30)
                .companyName("GS Vision")
                .build();

        when(firestore.collection("system_settings")).thenReturn(collection);
        when(collection.document("general")).thenReturn(docRef);
        when(docRef.get()).thenReturn(future);
        when(future.get()).thenReturn(snapshot);
        when(snapshot.exists()).thenReturn(true);
        when(snapshot.toObject(SystemSettings.class)).thenReturn(stored);

        SystemSettingsRepository settingsRepo = new SystemSettingsRepository(firestore);
        WarrantyService warrantyService = new WarrantyService(settingsRepo);

        int thresholdDays = warrantyService.getExpiringSoonThresholdDays();
        for (int i = 0; i < 50; i++) {
            assertEquals("ACTIVE", warrantyService.evaluateWarrantyStatus("2099-12-31", "ACTIVE", thresholdDays));
        }

        // Firestore is queried once per request (not cached across requests, and zero N+1 inside loops)
        verify(docRef, times(1)).get();

        // Next independent request reads fresh settings directly from Firestore (no stale cache)
        warrantyService.getExpiringSoonThresholdDays();
        verify(docRef, times(2)).get();
    }

    @Test
    void dashboardService_aggregatesConcurrentlyUsingLightweightBatchQuantities()
            throws ExecutionException, InterruptedException {
        DealerRepository dealerRepo = Mockito.mock(DealerRepository.class);
        ProductRepository productRepo = Mockito.mock(ProductRepository.class);
        LotRepository lotRepo = Mockito.mock(LotRepository.class);
        WarrantyClaimRepository claimRepo = Mockito.mock(WarrantyClaimRepository.class);
        ActivityLogRepository logRepo = Mockito.mock(ActivityLogRepository.class);
        ProductQrRepository qrRepo = Mockito.mock(ProductQrRepository.class);
        SystemSettingsRepository settingsRepo = Mockito.mock(SystemSettingsRepository.class);

        when(settingsRepo.getSettings()).thenReturn(SystemSettings.builder().expiringSoonThresholdDays(30).build());
        when(dealerRepo.findAll()).thenReturn(List.of(
                Dealer.builder().dealerId("D1").accountStatus("ACTIVE").build()
        ));
        when(productRepo.findAll()).thenReturn(List.of(
                Product.builder().productId("P1").name("Cam 1").build()
        ));
        when(lotRepo.findAll()).thenReturn(List.of(
                Lot.builder()
                        .lotId("L1")
                        .dealerName("Dealer 1")
                        .quantity(25)
                        .saleDate("2026-12-01")
                        .warrantyExpiryDate("2099-12-31")
                        .warrantyStatus("ACTIVE")
                        .build(),
                Lot.builder()
                        .lotId("L2")
                        .dealerName("Dealer 2")
                        .quantity(10)
                        .saleDate("2026-12-01")
                        .warrantyExpiryDate("2099-12-31")
                        .warrantyStatus("ACTIVE")
                        .build()
        ));
        when(claimRepo.findAll()).thenReturn(List.of(
                WarrantyClaim.builder().claimId("C1").status("SUBMITTED").build()
        ));
        when(logRepo.findRecent(10)).thenReturn(List.of());
        when(qrRepo.findBatchQuantitiesSummary(5000)).thenReturn(List.of(
                ProductQrCode.builder().totalQuantity(100).allocatedQuantity(35).availableQuantity(65).status("PARTIALLY_ALLOCATED").build()
        ));

        DashboardService service = new DashboardService(
                dealerRepo, productRepo, lotRepo, claimRepo, logRepo, qrRepo, new WarrantyService(settingsRepo)
        );

        DashboardStatsResponse stats = service.getAdminDashboardStats();
        assertEquals(1, stats.getTotalDealers());
        assertEquals(2, stats.getTotalLots());
        assertEquals(35, stats.getTotalUnitsAllocated());
        assertEquals(100, stats.getTotalUnitsGenerated());
        assertEquals(35, stats.getTotalAllocatedUnits());
        assertEquals(65, stats.getTotalAvailableUnits());
        assertEquals(1, stats.getPendingClaims());

        verify(settingsRepo, times(1)).getSettings();
        verify(qrRepo, times(1)).findBatchQuantitiesSummary(5000);
        verify(qrRepo, never()).findAll(any(), any(), any(), anyInt());
    }

    @Test
    void lotService_getAllLots_fetchesSettingsOnceAcrossAllLots() throws ExecutionException, InterruptedException {
        LotRepository lotRepo = Mockito.mock(LotRepository.class);
        SystemSettingsRepository settingsRepo = Mockito.mock(SystemSettingsRepository.class);
        when(settingsRepo.getSettings()).thenReturn(SystemSettings.builder().expiringSoonThresholdDays(30).build());

        List<Lot> manyLots = new ArrayList<>();
        for (int i = 0; i < 25; i++) {
            manyLots.add(Lot.builder()
                    .lotId("LOT-" + i)
                    .warrantyExpiryDate("2099-12-31")
                    .warrantyStatus("ACTIVE")
                    .createdAt("2026-12-01T00:00:00Z")
                    .build());
        }
        when(lotRepo.findAll()).thenReturn(manyLots);

        LotService lotService = new LotService(
                lotRepo,
                Mockito.mock(DealerRepository.class),
                Mockito.mock(ProductRepository.class),
                Mockito.mock(ProductQrRepository.class),
                Mockito.mock(ProductWarrantyRepository.class),
                new WarrantyService(settingsRepo),
                Mockito.mock(ActivityLogService.class),
                settingsRepo,
                Mockito.mock(QrCodeService.class)
        );

        List<Lot> result = lotService.getAllLots(null, null, null, null);
        assertEquals(25, result.size());
        verify(settingsRepo, times(1)).getSettings();
    }
}
