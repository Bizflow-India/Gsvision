package gs_vision.repository;

import com.google.cloud.firestore.DocumentReference;
import com.google.cloud.firestore.DocumentSnapshot;
import com.google.cloud.firestore.Firestore;
import gs_vision.model.SystemSettings;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Repository;

import java.util.concurrent.ExecutionException;

@Slf4j
@Repository
public class SystemSettingsRepository {

    private static final String COLLECTION_NAME = "system_settings";
    private static final String DOC_ID = "general";
    private final Firestore firestore;

    public SystemSettingsRepository(Firestore firestore) {
        this.firestore = firestore;
    }

    public SystemSettings getSettings() {
        try {
            DocumentSnapshot snapshot = firestore.collection(COLLECTION_NAME).document(DOC_ID).get().get();
            if (snapshot.exists()) {
                SystemSettings settings = snapshot.toObject(SystemSettings.class);
                if (settings != null) return settings;
            }
        } catch (Exception e) {
            log.warn("Could not retrieve system settings, using defaults: {}", e.getMessage());
        }
        return SystemSettings.builder().build();
    }

    public SystemSettings save(SystemSettings settings) throws ExecutionException, InterruptedException {
        settings.setId(DOC_ID);
        DocumentReference docRef = firestore.collection(COLLECTION_NAME).document(DOC_ID);
        docRef.set(settings).get();
        return settings;
    }
}
