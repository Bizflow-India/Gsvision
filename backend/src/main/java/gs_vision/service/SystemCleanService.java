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
