package gs_vision.service;

import gs_vision.dto.response.DashboardStatsResponse;
import gs_vision.model.*;
import gs_vision.repository.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.ExecutionException;
import java.util.stream.Collectors;

@Slf4j
@Service
public class DashboardService {

    private final DealerRepository dealerRepository;
    private final ProductRepository productRepository;
    private final LotRepository lotRepository;
    private final WarrantyClaimRepository claimRepository;
    private final ActivityLogRepository activityLogRepository;
    private final ProductQrRepository productQrRepository;
    private final WarrantyService warrantyService;

    public DashboardService(DealerRepository dealerRepository,
                            ProductRepository productRepository,
                            LotRepository lotRepository,
                            WarrantyClaimRepository claimRepository,
                            ActivityLogRepository activityLogRepository,
                            ProductQrRepository productQrRepository,
                            WarrantyService warrantyService) {
        this.dealerRepository = dealerRepository;
        this.productRepository = productRepository;
        this.lotRepository = lotRepository;
        this.claimRepository = claimRepository;
        this.activityLogRepository = activityLogRepository;
        this.productQrRepository = productQrRepository;
        this.warrantyService = warrantyService;
    }

    private <T> CompletableFuture<T> supplyBlocking(ThrowingSupplier<T> supplier) {
        return CompletableFuture.supplyAsync(() -> {
            try {
                return supplier.get();
            } catch (Exception e) {
                throw new CompletionException(e);
            }
        });
    }

    @FunctionalInterface
    private interface ThrowingSupplier<T> {
        T get() throws Exception;
    }

    private <T> T unwrapFuture(CompletableFuture<T> future) throws ExecutionException, InterruptedException {
        try {
            return future.get();
        } catch (ExecutionException e) {
            Throwable cause = e.getCause();
            if (cause instanceof CompletionException && cause.getCause() != null) {
                cause = cause.getCause();
            }
            if (cause instanceof ExecutionException ee) throw ee;
            if (cause instanceof InterruptedException ie) throw ie;
            if (cause instanceof RuntimeException re) throw re;
            throw new ExecutionException(cause);
        }
    }

    public DashboardStatsResponse getAdminDashboardStats() throws ExecutionException, InterruptedException {
        CompletableFuture<Integer> thresholdFuture = supplyBlocking(warrantyService::getExpiringSoonThresholdDays);
        CompletableFuture<List<Dealer>> dealersFuture = supplyBlocking(dealerRepository::findAll);
        CompletableFuture<List<Product>> productsFuture = supplyBlocking(productRepository::findAll);
        CompletableFuture<List<Lot>> lotsFuture = supplyBlocking(lotRepository::findAll);
        CompletableFuture<List<WarrantyClaim>> claimsFuture = supplyBlocking(claimRepository::findAll);
        CompletableFuture<List<ActivityLog>> recentLogsFuture = supplyBlocking(() -> activityLogRepository.findRecent(10));
        CompletableFuture<List<ProductQrCode>> batchesFuture = supplyBlocking(() -> productQrRepository.findBatchQuantitiesSummary(5000));

        int thresholdDays = unwrapFuture(thresholdFuture);
        List<Dealer> dealers = unwrapFuture(dealersFuture);
        List<Product> products = unwrapFuture(productsFuture);
        List<Lot> lots = unwrapFuture(lotsFuture);
        List<WarrantyClaim> claims = unwrapFuture(claimsFuture);
        List<ActivityLog> recentLogs = unwrapFuture(recentLogsFuture);

        long totalDealers = dealers.size();
        long activeDealers = dealers.stream().filter(d -> "ACTIVE".equalsIgnoreCase(d.getAccountStatus())).count();
        long totalProducts = products.size();
        long totalLots = lots.size();
        long totalUnits = lots.stream().mapToLong(Lot::getQuantity).sum();

        long activeWarranties = 0;
        long expiringSoon = 0;
        long expired = 0;
        long voidWarranties = 0;

        Map<String, Long> topDealersByUnits = new HashMap<>();
        Map<String, Long> monthlyLotAllocation = new TreeMap<>();

        for (Lot lot : lots) {
            String status = warrantyService.evaluateWarrantyStatus(
                    lot.getWarrantyExpiryDate(), lot.getWarrantyStatus(), thresholdDays);
            switch (status) {
                case "ACTIVE" -> activeWarranties++;
                case "EXPIRING_SOON" -> expiringSoon++;
                case "EXPIRED" -> expired++;
                case "VOID" -> voidWarranties++;
                default -> activeWarranties++;
            }

            // Top dealers by volume
            String dealerName = lot.getDealerName() != null ? lot.getDealerName() : "Unknown";
            topDealersByUnits.put(dealerName, topDealersByUnits.getOrDefault(dealerName, 0L) + lot.getQuantity());

            // Monthly allocation trend
            if (lot.getSaleDate() != null && lot.getSaleDate().length() >= 7) {
                String month = lot.getSaleDate().substring(0, 7); // YYYY-MM
                monthlyLotAllocation.put(month, monthlyLotAllocation.getOrDefault(month, 0L) + lot.getQuantity());
            }
        }

        long pendingClaims = claims.stream().filter(c -> "SUBMITTED".equalsIgnoreCase(c.getStatus()) || "UNDER_REVIEW".equalsIgnoreCase(c.getStatus())).count();
        long approvedClaims = claims.stream().filter(c -> "APPROVED".equalsIgnoreCase(c.getStatus())).count();
        long rejectedClaims = claims.stream().filter(c -> "REJECTED".equalsIgnoreCase(c.getStatus())).count();
        long inRepairClaims = claims.stream().filter(c -> "IN_REPAIR".equalsIgnoreCase(c.getStatus())).count();
        long resolvedClaims = claims.stream().filter(c -> "RESOLVED".equalsIgnoreCase(c.getStatus())).count();

        // Sort recent lots
        List<Lot> recentLots = lots.stream()
                .sorted((a, b) -> {
                    if (a.getCreatedAt() == null || b.getCreatedAt() == null) return 0;
                    return b.getCreatedAt().compareTo(a.getCreatedAt());
                })
                .limit(5)
                .collect(Collectors.toList());

        // Sort recent claims
        List<WarrantyClaim> recentClaims = claims.stream()
                .sorted((a, b) -> {
                    if (a.getCreatedAt() == null || b.getCreatedAt() == null) return 0;
                    return b.getCreatedAt().compareTo(a.getCreatedAt());
                })
                .limit(5)
                .collect(Collectors.toList());

        Map<String, Long> warrantyStatusDistribution = Map.of(
                "ACTIVE", activeWarranties,
                "EXPIRING_SOON", expiringSoon,
                "EXPIRED", expired,
                "VOID", voidWarranties
        );

        List<ProductQrCode> allBatches = unwrapFuture(batchesFuture);
        long totalBatches = allBatches.size();
        long totalUnitsGenerated = 0;
        long totalAllocatedUnits = 0;
        long totalAvailableUnits = 0;
        for (ProductQrCode b : allBatches) {
            int total = b.getTotalQuantity() > 0 ? b.getTotalQuantity() : 1;
            int alloc = b.getAllocatedQuantity();
            int avail = b.getAvailableQuantity() > 0 ? b.getAvailableQuantity() : (total - alloc);
            totalUnitsGenerated += total;
            totalAllocatedUnits += alloc;
            totalAvailableUnits += Math.max(0, avail);
        }

        return DashboardStatsResponse.builder()
                .totalDealers(totalDealers)
                .activeDealers(activeDealers)
                .totalProducts(totalProducts)
                .totalLots(totalLots)
                .totalUnitsAllocated(totalUnits)
                .totalBatches(totalBatches)
                .totalUnitsGenerated(totalUnitsGenerated)
                .totalAllocatedUnits(totalAllocatedUnits)
                .totalAvailableUnits(totalAvailableUnits)
                .totalQrGenerated(totalBatches)
                .unallocatedQrCount(totalAvailableUnits)
                .allocatedQrCount(totalAllocatedUnits)
                .totalProductWarranties(totalAllocatedUnits)
                .activeWarranties(activeWarranties)
                .expiringSoonWarranties(expiringSoon)
                .expiredWarranties(expired)
                .voidWarranties(voidWarranties)
                .pendingClaims(pendingClaims)
                .approvedClaims(approvedClaims)
                .rejectedClaims(rejectedClaims)
                .inRepairClaims(inRepairClaims)
                .resolvedClaims(resolvedClaims)
                .recentLots(recentLots)
                .recentClaims(recentClaims)
                .recentActivities(recentLogs)
                .warrantyStatusDistribution(warrantyStatusDistribution)
                .topDealersByUnits(topDealersByUnits)
                .monthlyLotAllocation(monthlyLotAllocation)
                .build();
    }
}
