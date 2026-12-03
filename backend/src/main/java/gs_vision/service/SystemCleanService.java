package gs_vision.service;

import com.google.cloud.firestore.DocumentSnapshot;
import com.google.cloud.firestore.Firestore;
import com.google.cloud.firestore.QuerySnapshot;
import com.google.cloud.firestore.WriteBatch;
import gs_vision.repository.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.concurrent.ExecutionException;

@Slf4j
@Service
public class SystemCleanService {

    private final Firestore firestore;
    private DealerRepository dealerRepository;
    private ProductRepository productRepository;
    private ProductQrRepository productQrRepository;
    private LotRepository lotRepository;
    private WarrantyClaimRepository warrantyClaimRepository;
    private ActivityLogRepository activityLogRepository;

    public SystemCleanService(Firestore firestore) {
        this.firestore = firestore;
    }

    @Autowired(required = false)
    public void setRepositories(
            DealerRepository dealerRepository,
            ProductRepository productRepository,
            ProductQrRepository productQrRepository,
            LotRepository lotRepository,
            WarrantyClaimRepository warrantyClaimRepository,
            ActivityLogRepository activityLogRepository) {
        this.dealerRepository = dealerRepository;
        this.productRepository = productRepository;
        this.productQrRepository = productQrRepository;
        this.lotRepository = lotRepository;
        this.warrantyClaimRepository = warrantyClaimRepository;
        this.activityLogRepository = activityLogRepository;
    }

    public void clearAllTestData() throws ExecutionException, InterruptedException {
        String[] collectionsToClear = {
            "products",
            "dealers",
            "product_qr_inventory",
            "lots",
            "product_warranties",
            "warranty_claims",
            "activity_logs"
        };

        for (String coll : collectionsToClear) {
            QuerySnapshot snapshot = firestore.collection(coll).get().get();
            WriteBatch batch = firestore.batch();
            int count = 0;
            for (DocumentSnapshot doc : snapshot.getDocuments()) {
                batch.delete(doc.getReference());
                count++;
                if (count % 400 == 0) {
                    batch.commit().get();
                    batch = firestore.batch();
                }
            }
            if (count > 0 && count % 400 != 0) {
                batch.commit().get();
            }
            log.info("Cleared {} documents from collection '{}'", count, coll);
        }

        if (dealerRepository != null) dealerRepository.evictCache();
        if (productRepository != null) productRepository.evictCache();
        if (productQrRepository != null) productQrRepository.evictCache();
        if (lotRepository != null) lotRepository.evictCache();
        if (warrantyClaimRepository != null) warrantyClaimRepository.evictCache();
        if (activityLogRepository != null) activityLogRepository.evictCache();

        log.info("Successfully cleaned all products, dealers, and test data. Users (admin logins) and system settings are preserved.");
    }
}
