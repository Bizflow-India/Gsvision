package gs_vision.controller;

import gs_vision.dto.request.DealerCreateRequest;
import gs_vision.dto.response.ApiResponse;
import gs_vision.model.Dealer;
import gs_vision.model.Lot;
import gs_vision.model.WarrantyClaim;
import gs_vision.security.UserPrincipal;
import gs_vision.service.DealerService;
import gs_vision.service.LotService;
import gs_vision.service.WarrantyClaimService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.concurrent.ExecutionException;

@RestController
@RequestMapping("/api/admin/dealers")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminDealerController {

    private final DealerService dealerService;
    private final LotService lotService;
    private final WarrantyClaimService claimService;

    public AdminDealerController(DealerService dealerService, LotService lotService, WarrantyClaimService claimService) {
        this.dealerService = dealerService;
        this.lotService = lotService;
        this.claimService = claimService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Dealer>>> getAllDealers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false, defaultValue = "ALL") String status)
            throws ExecutionException, InterruptedException {
        List<Dealer> dealers = dealerService.getAllDealers(search, status);
        return ResponseEntity.ok(ApiResponse.ok("Dealers retrieved successfully", dealers));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Dealer>> getDealerById(@PathVariable String id)
            throws ExecutionException, InterruptedException {
        Dealer dealer = dealerService.getDealerById(id);
        return ResponseEntity.ok(ApiResponse.ok("Dealer retrieved successfully", dealer));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Dealer>> createDealer(
            @Valid @RequestBody DealerCreateRequest request,
            @AuthenticationPrincipal UserPrincipal principal)
            throws ExecutionException, InterruptedException {
        String adminEmail = principal != null ? principal.getEmail() : "ADMIN";
        Dealer created = dealerService.createDealer(request, adminEmail);
        return ResponseEntity.ok(ApiResponse.ok("Dealer created successfully", created));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<Dealer>> updateDealer(
            @PathVariable String id,
            @Valid @RequestBody DealerCreateRequest request,
            @AuthenticationPrincipal UserPrincipal principal)
            throws ExecutionException, InterruptedException {
        String adminEmail = principal != null ? principal.getEmail() : "ADMIN";
        Dealer updated = dealerService.updateDealer(id, request, adminEmail);
        return ResponseEntity.ok(ApiResponse.ok("Dealer updated successfully", updated));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<Dealer>> toggleStatus(
            @PathVariable String id,
            @RequestParam boolean active,
            @AuthenticationPrincipal UserPrincipal principal)
            throws ExecutionException, InterruptedException {
        String adminEmail = principal != null ? principal.getEmail() : "ADMIN";
        Dealer updated = dealerService.toggleDealerStatus(id, active, adminEmail);
        return ResponseEntity.ok(ApiResponse.ok("Dealer status updated successfully", updated));
    }

    @GetMapping("/{id}/lots")
    public ResponseEntity<ApiResponse<List<Lot>>> getDealerLots(@PathVariable String id)
            throws ExecutionException, InterruptedException {
        List<Lot> lots = lotService.getLotsForDealer(id);
        return ResponseEntity.ok(ApiResponse.ok("Dealer lots retrieved successfully", lots));
    }

    @GetMapping("/{id}/claims")
    public ResponseEntity<ApiResponse<List<WarrantyClaim>>> getDealerClaims(@PathVariable String id)
            throws ExecutionException, InterruptedException {
        List<WarrantyClaim> claims = claimService.getClaimsForDealer(id);
        return ResponseEntity.ok(ApiResponse.ok("Dealer claims retrieved successfully", claims));
    }
}
