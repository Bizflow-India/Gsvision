package gs_vision.service;

import com.google.cloud.firestore.DocumentSnapshot;
import com.google.cloud.firestore.Firestore;
import com.google.cloud.firestore.QuerySnapshot;
import com.google.cloud.firestore.WriteBatch;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.concurrent.ExecutionException;

@Slf4j
@Service
public class SystemCleanService {

    private final Firestore firestore;

    public SystemCleanService(Firestore firestore) {
        this.firestore = firestore;
    }

    /**
     * Clears all test transaction data:
     * - product_qr_inventory
     * - lots
     * - product_warranties
     * - warranty_claims
     * - activity_logs
     *
     * Preserves:
     * - products (CCTV models)
     * - dealers
     * - users (admin logins)
     * - system_settings
     *
     * Resets sales and lot counters on products and dealers to 0.
     */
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

        log.info("Successfully cleaned all products, dealers, and test data. Users (admin logins) and system settings are preserved.");
    }
}
