package gs_vision.controller;

import gs_vision.dto.response.ApiResponse;
import gs_vision.dto.response.DashboardStatsResponse;
import gs_vision.model.ActivityLog;
import gs_vision.model.SystemSettings;
import gs_vision.repository.SystemSettingsRepository;
import gs_vision.service.ActivityLogService;
import gs_vision.service.DashboardService;
import gs_vision.service.SystemCleanService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.concurrent.ExecutionException;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminDashboardController {

    private final DashboardService dashboardService;
    private final ActivityLogService activityLogService;
    private final SystemSettingsRepository settingsRepository;
    private final SystemCleanService systemCleanService;

    public AdminDashboardController(DashboardService dashboardService,
                                    ActivityLogService activityLogService,
                                    SystemSettingsRepository settingsRepository,
                                    SystemCleanService systemCleanService) {
        this.dashboardService = dashboardService;
        this.activityLogService = activityLogService;
        this.settingsRepository = settingsRepository;
        this.systemCleanService = systemCleanService;
    }

    @GetMapping("/dashboard/stats")
    public ResponseEntity<ApiResponse<DashboardStatsResponse>> getDashboardStats()
            throws ExecutionException, InterruptedException {
        DashboardStatsResponse stats = dashboardService.getAdminDashboardStats();
        return ResponseEntity.ok(ApiResponse.ok("Dashboard statistics retrieved successfully", stats));
    }

    @GetMapping("/activity-logs")
    public ResponseEntity<ApiResponse<List<ActivityLog>>> getActivityLogs(
            @RequestParam(defaultValue = "100") int limit)
            throws ExecutionException, InterruptedException {
        List<ActivityLog> logs = activityLogService.getRecentLogs(limit);
        return ResponseEntity.ok(ApiResponse.ok("Activity logs retrieved successfully", logs));
    }

    @GetMapping("/settings")
    public ResponseEntity<ApiResponse<SystemSettings>> getSettings() {
        SystemSettings settings = settingsRepository.getSettings();
        return ResponseEntity.ok(ApiResponse.ok("Settings retrieved successfully", settings));
    }

    @PutMapping("/settings")
    public ResponseEntity<ApiResponse<SystemSettings>> updateSettings(@RequestBody SystemSettings settings)
            throws ExecutionException, InterruptedException {
        SystemSettings saved = settingsRepository.save(settings);
        return ResponseEntity.ok(ApiResponse.ok("Settings saved successfully", saved));
    }

    @PostMapping("/system/clear-data")
    public ResponseEntity<ApiResponse<String>> clearTestData()
            throws ExecutionException, InterruptedException {
        systemCleanService.clearAllTestData();
        return ResponseEntity.ok(ApiResponse.ok(
                "All test transaction data, lots, warranties, claims, and QR inventory successfully cleared. Products, dealers, and system settings have been preserved.",
                "SUCCESS"));
    }
}
