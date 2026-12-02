package gs_vision.controller;

import gs_vision.dto.request.LotAllocationRequest;
import gs_vision.dto.request.LotCreateRequest;
import gs_vision.dto.response.ApiResponse;
import gs_vision.model.Lot;
import gs_vision.security.UserPrincipal;
import gs_vision.service.LotService;
import gs_vision.service.QrCodeService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.concurrent.ExecutionException;

@RestController
@RequestMapping("/api/admin/lots")
@PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
public class AdminLotController {

    private final LotService lotService;
    private final QrCodeService qrCodeService;

    public AdminLotController(LotService lotService, QrCodeService qrCodeService) {
        this.lotService = lotService;
        this.qrCodeService = qrCodeService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Lot>>> getAllLots(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String dealerId,
            @RequestParam(required = false) String productId,
            @RequestParam(required = false) String status)
            throws ExecutionException, InterruptedException {
        List<Lot> lots = lotService.getAllLots(search, dealerId, productId, status);
        return ResponseEntity.ok(ApiResponse.ok("Lots retrieved successfully", lots));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Lot>> getLotById(@PathVariable String id)
            throws ExecutionException, InterruptedException {
        Lot lot = lotService.getLotById(id);
        return ResponseEntity.ok(ApiResponse.ok("Lot retrieved successfully", lot));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Lot>> createLot(
            @Valid @RequestBody LotCreateRequest request,
            @AuthenticationPrincipal UserPrincipal principal)
            throws ExecutionException, InterruptedException {
        String adminEmail = principal != null ? principal.getEmail() : "ADMIN";
        Lot created = lotService.createLot(request, adminEmail);
        return ResponseEntity.ok(ApiResponse.ok("Lot created successfully", created));
    }

    @PostMapping("/allocate")
    public ResponseEntity<ApiResponse<Lot>> allocateLot(
            @Valid @RequestBody LotAllocationRequest request,
            @AuthenticationPrincipal UserPrincipal principal)
            throws ExecutionException, InterruptedException {
        String adminEmail = principal != null ? principal.getEmail() : "ADMIN";
        Lot created = lotService.allocateLot(request, adminEmail);
        return ResponseEntity.ok(ApiResponse.ok(
                String.format("Successfully allocated Lot %s with %d physical units to Dealer",
                        created.getLotNumber(), created.getQuantity()),
                created));
    }

    @PatchMapping("/{id}/void")
    public ResponseEntity<ApiResponse<Lot>> voidLotWarranty(
            @PathVariable String id,
            @RequestParam String reason,
            @AuthenticationPrincipal UserPrincipal principal)
            throws ExecutionException, InterruptedException {
        String adminEmail = principal != null ? principal.getEmail() : "ADMIN";
        Lot voided = lotService.voidWarranty(id, reason, adminEmail);
        return ResponseEntity.ok(ApiResponse.ok("Lot warranty voided successfully", voided));
    }

    @GetMapping(value = "/{id}/qr-image", produces = MediaType.IMAGE_PNG_VALUE)
    public ResponseEntity<byte[]> downloadLotQrImage(@PathVariable String id,
                                                     @RequestParam(defaultValue = "400") int size)
            throws ExecutionException, InterruptedException {
        Lot lot = lotService.getLotById(id);
        byte[] qrBytes = qrCodeService.generateQrCodePng(lot.getQrCodeDataUrl() != null ? lot.getQrToken() : lot.getLotNumber(), size, size);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + lot.getLotNumber() + "-QR.png\"")
                .body(qrBytes);
    }
}
