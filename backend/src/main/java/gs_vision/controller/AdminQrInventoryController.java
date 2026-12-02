package gs_vision.controller;

import gs_vision.dto.request.QrGenerateRequest;
import gs_vision.dto.request.QrScanValidateRequest;
import gs_vision.dto.response.ApiResponse;
import gs_vision.dto.response.ProductInventorySummaryDto;
import gs_vision.model.ProductQrCode;
import gs_vision.security.UserPrincipal;
import gs_vision.service.QrCodeService;
import gs_vision.service.QrInventoryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutionException;

@RestController
@RequestMapping("/api/admin/qr-inventory")
@PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
public class AdminQrInventoryController {

    private final QrInventoryService qrInventoryService;
    private final QrCodeService qrCodeService;

    public AdminQrInventoryController(QrInventoryService qrInventoryService, QrCodeService qrCodeService) {
        this.qrInventoryService = qrInventoryService;
        this.qrCodeService = qrCodeService;
    }

    @PostMapping("/generate")
    public ResponseEntity<ApiResponse<List<ProductQrCode>>> generateBulkQrs(
            @Valid @RequestBody QrGenerateRequest request,
            @AuthenticationPrincipal UserPrincipal principal)
            throws ExecutionException, InterruptedException {
        String adminEmail = principal != null ? principal.getEmail() : "ADMIN";
        List<ProductQrCode> generated = qrInventoryService.generateBulkQrs(request, adminEmail);
        return ResponseEntity.ok(ApiResponse.ok(
                String.format("Successfully generated %d physical product QR codes in inventory", generated.size()),
                generated));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ProductQrCode>>> getAllQrs(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String productId,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "500") int limit)
            throws ExecutionException, InterruptedException {
        List<ProductQrCode> list = qrInventoryService.getAllQrs(search, productId, status, limit);
        return ResponseEntity.ok(ApiResponse.ok("QR inventory retrieved successfully", list));
    }

    @GetMapping("/by-product")
    public ResponseEntity<ApiResponse<List<ProductInventorySummaryDto>>> getInventoryByProduct(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status)
            throws ExecutionException, InterruptedException {
        List<ProductInventorySummaryDto> list = qrInventoryService.getInventoryByProduct(search, status);
        return ResponseEntity.ok(ApiResponse.ok("Product-wise inventory summary retrieved successfully", list));
    }

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getInventoryStats()
            throws ExecutionException, InterruptedException {
        Map<String, Object> stats = qrInventoryService.getInventoryStats();
        return ResponseEntity.ok(ApiResponse.ok("QR inventory statistics retrieved", stats));
    }

    @GetMapping("/available")
    public ResponseEntity<ApiResponse<List<ProductQrCode>>> getAvailableBatches(
            @RequestParam(required = false) String productId)
            throws ExecutionException, InterruptedException {
        List<ProductQrCode> list = qrInventoryService.getAvailableBatches(productId);
        return ResponseEntity.ok(ApiResponse.ok("Available batches retrieved successfully", list));
    }

    @PostMapping("/validate-scan")
    public ResponseEntity<ApiResponse<Map<String, Object>>> validateScan(
            @Valid @RequestBody QrScanValidateRequest request)
            throws ExecutionException, InterruptedException {
        Map<String, Object> result = qrInventoryService.validateScan(request);
        boolean isValid = Boolean.TRUE.equals(result.get("valid"));
        String message = isValid ? "QR code validated successfully for allocation" : (String) result.get("error");
        return ResponseEntity.ok(ApiResponse.ok(message, result));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ProductQrCode>> getQrById(@PathVariable String id)
            throws ExecutionException, InterruptedException {
        ProductQrCode qr = qrInventoryService.getQrById(id);
        return ResponseEntity.ok(ApiResponse.ok("QR details retrieved successfully", qr));
    }

    @GetMapping("/token/{token}")
    public ResponseEntity<ApiResponse<ProductQrCode>> getQrByToken(@PathVariable String token)
            throws ExecutionException, InterruptedException {
        ProductQrCode qr = qrInventoryService.getQrByToken(token);
        return ResponseEntity.ok(ApiResponse.ok("QR details retrieved successfully", qr));
    }

    @GetMapping(value = "/{id}/qr-image", produces = MediaType.IMAGE_PNG_VALUE)
    public ResponseEntity<byte[]> downloadQrImage(
            @PathVariable String id,
            @RequestParam(defaultValue = "400") int size)
            throws ExecutionException, InterruptedException {
        ProductQrCode qr = qrInventoryService.getQrById(id);
        byte[] qrBytes = qrCodeService.generateQrCodePng(qr.getQrToken(), size, size);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + qr.getQrId() + "-QR.png\"")
                .body(qrBytes);
    }
}
