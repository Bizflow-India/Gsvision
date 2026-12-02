package gs_vision.controller;

import gs_vision.service.ReportService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.concurrent.ExecutionException;

@RestController
@RequestMapping("/api/admin/reports")
@PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
public class AdminReportController {

    private final ReportService reportService;

    public AdminReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/lots/csv")
    public ResponseEntity<byte[]> exportLotsCsv() throws ExecutionException, InterruptedException {
        byte[] csv = reportService.exportLotsCsv();
        String filename = "GS_Vision_Lots_" + LocalDate.now() + ".csv";

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csv);
    }

    @GetMapping("/dealers/csv")
    public ResponseEntity<byte[]> exportDealersCsv() throws ExecutionException, InterruptedException {
        byte[] csv = reportService.exportDealersCsv();
        String filename = "GS_Vision_Dealers_" + LocalDate.now() + ".csv";

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csv);
    }

    @GetMapping("/claims/csv")
    public ResponseEntity<byte[]> exportClaimsCsv() throws ExecutionException, InterruptedException {
        byte[] csv = reportService.exportClaimsCsv();
        String filename = "GS_Vision_Claims_" + LocalDate.now() + ".csv";

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csv);
    }
}
