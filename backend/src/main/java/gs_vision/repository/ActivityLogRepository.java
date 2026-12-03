package gs_vision.repository;

import com.google.api.core.ApiFuture;
import com.google.cloud.firestore.*;
import gs_vision.model.ActivityLog;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.Executor;
import java.util.concurrent.Executors;

@Slf4j
@Repository
public class ActivityLogRepository {

    private static final String COLLECTION_NAME = "activity_logs";
    private static final long CACHE_TTL_MS = 15_000L;
    private static final Executor LOG_EXECUTOR = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "activity-log-writer");
        t.setDaemon(true);
        return t;
    });
    private final Firestore firestore;
    private volatile List<ActivityLog> recentCache;
    private volatile int recentCacheLimit = 0;
    private volatile long recentCacheAtMs = 0L;

    public ActivityLogRepository(Firestore firestore) {
        this.firestore = firestore;
    }

    public void evictCache() {
        recentCache = null;
        recentCacheLimit = 0;
        recentCacheAtMs = 0L;
    }

    public ActivityLog save(ActivityLog logEntity) {
        evictCache();
        try {
            DocumentReference docRef = firestore.collection(COLLECTION_NAME).document(logEntity.getLogId());
            ApiFuture<WriteResult> future = docRef.set(logEntity);
            future.addListener(() -> {
                try {
                    future.get();
                } catch (Exception e) {
                    log.warn("Async activity log persistence failed: {}", e.getMessage());
                }
            }, LOG_EXECUTOR);
            return logEntity;
        } catch (Exception e) {
            log.error("Failed to schedule activity log: {}", e.getMessage());
            return logEntity;
        }
    }

    public List<ActivityLog> findRecent(int limit) throws ExecutionException, InterruptedException {
        long now = System.currentTimeMillis();
        List<ActivityLog> cached = recentCache;
        if (cached != null && recentCacheLimit >= limit && (now - recentCacheAtMs) < CACHE_TTL_MS) {
            return new ArrayList<>(cached.subList(0, Math.min(limit, cached.size())));
        }
        List<ActivityLog> logs = new ArrayList<>();
        QuerySnapshot query = firestore.collection(COLLECTION_NAME)
                .limit(limit)
                .get().get();
        for (QueryDocumentSnapshot document : query.getDocuments()) {
            logs.add(document.toObject(ActivityLog.class));
        }
        // sort by timestamp descending in memory if needed
        logs.sort((a, b) -> {
            if (a.getTimestamp() == null || b.getTimestamp() == null) return 0;
            return b.getTimestamp().compareTo(a.getTimestamp());
        });
        recentCache = List.copyOf(logs);
        recentCacheLimit = limit;
        recentCacheAtMs = System.currentTimeMillis();
        return logs;
    }

    public List<ActivityLog> findAll() throws ExecutionException, InterruptedException {
        return findRecent(500);
    }
}
