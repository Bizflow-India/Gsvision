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
    private static final long CACHE_TTL_MS = 60_000L;

    private final Firestore firestore;
    private volatile SystemSettings cachedSettings;
    private volatile long cacheLoadedAtMs = 0L;

    public SystemSettingsRepository(Firestore firestore) {
        this.firestore = firestore;
    }

    public SystemSettings getSettings() {
        long now = System.currentTimeMillis();
        SystemSettings snapshotCache = cachedSettings;
        if (snapshotCache != null && (now - cacheLoadedAtMs) < CACHE_TTL_MS) {
            return snapshotCache;
        }
        try {
            DocumentSnapshot snapshot = firestore.collection(COLLECTION_NAME).document(DOC_ID).get().get();
            if (snapshot.exists()) {
                SystemSettings settings = snapshot.toObject(SystemSettings.class);
                if (settings != null) {
                    cachedSettings = settings;
                    cacheLoadedAtMs = now;
                    return settings;
                }
            }
        } catch (Exception e) {
            log.warn("Could not retrieve system settings, using defaults: {}", e.getMessage());
            if (snapshotCache != null) {
                return snapshotCache;
            }
        }
        SystemSettings defaults = SystemSettings.builder().build();
        cachedSettings = defaults;
        cacheLoadedAtMs = now;
        return defaults;
    }

    public SystemSettings save(SystemSettings settings) throws ExecutionException, InterruptedException {
        settings.setId(DOC_ID);
        DocumentReference docRef = firestore.collection(COLLECTION_NAME).document(DOC_ID);
        docRef.set(settings).get();
        cachedSettings = settings;
        cacheLoadedAtMs = System.currentTimeMillis();
        return settings;
    }
}
