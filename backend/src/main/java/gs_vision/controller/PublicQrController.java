package gs_vision.controller;

import gs_vision.dto.response.ApiResponse;
import gs_vision.dto.response.PublicLotQrResponse;
import gs_vision.model.Lot;
import gs_vision.service.LotService;
import gs_vision.service.QrCodeService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.concurrent.ExecutionException;

@RestController
@RequestMapping("/api/public")
public class PublicQrController {

    private final LotService lotService;
    private final QrCodeService qrCodeService;

    public PublicQrController(LotService lotService, QrCodeService qrCodeService) {
        this.lotService = lotService;
        this.qrCodeService = qrCodeService;
    }

    @GetMapping("/lot/{qrToken}")
    public ResponseEntity<ApiResponse<PublicLotQrResponse>> getPublicLotDetails(@PathVariable String qrToken)
            throws ExecutionException, InterruptedException {
        PublicLotQrResponse details = lotService.getPublicLotDetails(qrToken);
        return ResponseEntity.ok(ApiResponse.ok("Lot details retrieved successfully", details));
    }

    @GetMapping(value = "/lot/{qrToken}/qr-image", produces = MediaType.IMAGE_PNG_VALUE)
    public ResponseEntity<byte[]> getPublicLotQrImage(@PathVariable String qrToken,
                                                      @RequestParam(defaultValue = "350") int size)
            throws ExecutionException, InterruptedException {
        Lot lot = lotService.getLotByQrToken(qrToken);
        byte[] qrBytes = qrCodeService.generateQrCodePng(lot.getQrCodeDataUrl() != null ? lot.getQrToken() : qrToken, size, size);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + lot.getLotNumber() + "-QR.png\"")
                .body(qrBytes);
    }
}
