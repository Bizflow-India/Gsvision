package gs_vision.controller;

import gs_vision.dto.request.ClaimCreateRequest;
import gs_vision.dto.request.ClaimStatusUpdateRequest;
import gs_vision.dto.response.ApiResponse;
import gs_vision.model.WarrantyClaim;
import gs_vision.security.UserPrincipal;
import gs_vision.service.WarrantyClaimService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.concurrent.ExecutionException;

@RestController
@RequestMapping("/api/admin/claims")
@PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
public class AdminClaimController {

    private final WarrantyClaimService claimService;

    public AdminClaimController(WarrantyClaimService claimService) {
        this.claimService = claimService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<WarrantyClaim>>> getAllClaims(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String dealerId,
            @RequestParam(required = false) String search)
            throws ExecutionException, InterruptedException {
        List<WarrantyClaim> claims = claimService.getAllClaims(status, dealerId, search);
        return ResponseEntity.ok(ApiResponse.ok("Warranty claims retrieved successfully", claims));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<WarrantyClaim>> getClaimById(@PathVariable String id)
            throws ExecutionException, InterruptedException {
        WarrantyClaim claim = claimService.getClaimById(id);
        return ResponseEntity.ok(ApiResponse.ok("Warranty claim retrieved successfully", claim));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<WarrantyClaim>> createClaim(
            @Valid @RequestBody ClaimCreateRequest request,
            @AuthenticationPrincipal UserPrincipal principal)
            throws ExecutionException, InterruptedException {
        String adminEmail = principal != null ? principal.getEmail() : "ADMIN";
        WarrantyClaim created = claimService.submitClaim(request, adminEmail);
        return ResponseEntity.ok(ApiResponse.ok("Warranty claim registered successfully", created));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<WarrantyClaim>> updateClaimStatus(
            @PathVariable String id,
            @Valid @RequestBody ClaimStatusUpdateRequest request,
            @AuthenticationPrincipal UserPrincipal principal)
            throws ExecutionException, InterruptedException {
        String adminEmail = principal != null ? principal.getEmail() : "ADMIN";
        WarrantyClaim updated = claimService.updateClaimStatus(id, request, adminEmail);
        return ResponseEntity.ok(ApiResponse.ok("Warranty claim status updated to " + updated.getStatus(), updated));
    }
}
