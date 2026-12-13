package gs_vision.service;

import gs_vision.model.ActivityLog;
import gs_vision.repository.ActivityLogRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;

@Slf4j
@Service
public class ActivityLogService {

    private final ActivityLogRepository repository;

    public ActivityLogService(ActivityLogRepository repository) {
        this.repository = repository;
    }

    public void log(String action, String entityType, String entityId, String performedBy, String description, Map<String, Object> details) {
        CompletableFuture.runAsync(() -> {
            try {
                ActivityLog logEntry = ActivityLog.builder()
                        .logId("LOG-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                        .action(action)
                        .entityType(entityType)
                        .entityId(entityId)
                        .performedBy(performedBy != null ? performedBy : "SYSTEM")
                        .description(description)
                        .details(details)
                        .timestamp(Instant.now().toString())
                        .build();

                repository.save(logEntry);
            } catch (Exception e) {
                log.warn("Failed to record activity log: {}", e.getMessage());
            }
        });
    }

    public List<ActivityLog> getRecentLogs(int limit) throws ExecutionException, InterruptedException {
        return repository.findRecent(limit);
    }
}
