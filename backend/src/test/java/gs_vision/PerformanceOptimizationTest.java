package gs_vision;

import com.google.api.core.ApiFuture;
import com.google.cloud.firestore.CollectionReference;
import com.google.cloud.firestore.DocumentReference;
import com.google.cloud.firestore.DocumentSnapshot;
import com.google.cloud.firestore.Firestore;
import gs_vision.dto.response.DashboardStatsResponse;
import gs_vision.model.*;
import gs_vision.repository.*;
import gs_vision.service.DashboardService;
import gs_vision.service.WarrantyService;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.util.List;
import java.util.concurrent.ExecutionException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PerformanceOptimizationTest {

    @Test
    @SuppressWarnings("unchecked")
    void systemSettingsRepository_cachesSettingsAcrossRepeatedWarrantyEvaluations() throws Exception {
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

        for (int i = 0; i < 50; i++) {
            assertEquals("ACTIVE", warrantyService.evaluateWarrantyStatus("2099-12-31", "ACTIVE"));
        }

        // Firestore should only be queried once across 50 loop evaluations thanks to in-memory cache
        verify(docRef, times(1)).get();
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
                        .build()
        ));
        when(claimRepo.findAll()).thenReturn(List.of(
                WarrantyClaim.builder().claimId("C1").status("SUBMITTED").build()
        ));
        when(logRepo.findRecent(10)).thenReturn(List.of());
        when(qrRepo.findBatchQuantitiesSummary(5000)).thenReturn(List.of(
                ProductQrCode.builder().totalQuantity(100).allocatedQuantity(25).availableQuantity(75).status("PARTIALLY_ALLOCATED").build()
        ));

        DashboardService service = new DashboardService(
                dealerRepo, productRepo, lotRepo, claimRepo, logRepo, qrRepo, new WarrantyService(settingsRepo)
        );

        DashboardStatsResponse stats = service.getAdminDashboardStats();
        assertEquals(1, stats.getTotalDealers());
        assertEquals(1, stats.getTotalLots());
        assertEquals(25, stats.getTotalUnitsAllocated());
        assertEquals(100, stats.getTotalUnitsGenerated());
        assertEquals(25, stats.getTotalAllocatedUnits());
        assertEquals(75, stats.getTotalAvailableUnits());
        assertEquals(1, stats.getPendingClaims());

        verify(qrRepo, times(1)).findBatchQuantitiesSummary(5000);
        verify(qrRepo, never()).findAll(any(), any(), any(), anyInt());
    }

    @Test
    @SuppressWarnings("unchecked")
    void dealerRepository_cachesFindAllAndEvictsOnSave() throws Exception {
        Firestore firestore = Mockito.mock(Firestore.class);
        com.google.cloud.firestore.CollectionReference collection = Mockito.mock(com.google.cloud.firestore.CollectionReference.class);
        com.google.cloud.firestore.DocumentReference docRef = Mockito.mock(com.google.cloud.firestore.DocumentReference.class);
        com.google.api.core.ApiFuture<com.google.cloud.firestore.QuerySnapshot> queryFuture = Mockito.mock(com.google.api.core.ApiFuture.class);
        com.google.cloud.firestore.QuerySnapshot querySnapshot = Mockito.mock(com.google.cloud.firestore.QuerySnapshot.class);
        com.google.api.core.ApiFuture<com.google.cloud.firestore.WriteResult> writeFuture = Mockito.mock(com.google.api.core.ApiFuture.class);

        when(firestore.collection("dealers")).thenReturn(collection);
        when(collection.get()).thenReturn(queryFuture);
        when(queryFuture.get()).thenReturn(querySnapshot);
        when(querySnapshot.getDocuments()).thenReturn(List.of());
        when(collection.document(anyString())).thenReturn(docRef);
        doReturn(writeFuture).when(docRef).set(any(Dealer.class));
        when(writeFuture.get()).thenReturn(null);

        DealerRepository repo = new DealerRepository(firestore);

        // Two consecutive reads should hit Firestore only once
        repo.findAll();
        repo.findAll();
        verify(collection, times(1)).get();

        // Saving a dealer evicts cache so the next findAll queries Firestore again
        repo.save(Dealer.builder().dealerId("DLR-1").name("Test").build());
        repo.findAll();
        verify(collection, times(2)).get();
    }
}
