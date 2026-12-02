package gs_vision.dto.response;

import gs_vision.model.ActivityLog;
import gs_vision.model.Lot;
import gs_vision.model.WarrantyClaim;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardStatsResponse {
    private long totalDealers;
    private long activeDealers;
    private long totalProducts;
    private long totalLots;
    private long totalUnitsAllocated;

    // QR Batch Inventory Metrics
    private long totalBatches;              // Total Batch QR codes generated
    private long totalUnitsGenerated;        // Sum of all physical units in batches
    private long totalAllocatedUnits;        // Physical units allocated to dealers
    private long totalAvailableUnits;        // Physical units still available in stock
    
    // Legacy QR Inventory metric aliases
    private long totalQrGenerated;
    private long unallocatedQrCount;
    private long allocatedQrCount;
    private long totalProductWarranties;

    private long activeWarranties;
    private long expiringSoonWarranties;
    private long expiredWarranties;
    private long voidWarranties;

    private long pendingClaims;
    private long approvedClaims;
    private long rejectedClaims;
    private long inRepairClaims;
    private long resolvedClaims;

    private List<Lot> recentLots;
    private List<WarrantyClaim> recentClaims;
    private List<ActivityLog> recentActivities;

    private Map<String, Long> warrantyStatusDistribution;
    private Map<String, Long> topDealersByUnits;
    private Map<String, Long> monthlyLotAllocation;
}
