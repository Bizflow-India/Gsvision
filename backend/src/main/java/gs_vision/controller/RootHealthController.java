package gs_vision.controller;

import gs_vision.dto.response.ApiResponse;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Public root and health-check endpoints for deployment platforms (e.g. Render).
 */
@RestController
public class RootHealthController {

    /**
     * Root endpoint confirming that the GS Vision API is online.
     */
    @GetMapping(value = "/", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ApiResponse<Map<String, Object>>> root() {
        Map<String, Object> info = new LinkedHashMap<>();
        info.put("service", "GS Vision API");
        info.put("status", "UP");
        info.put("health", "/health");
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_JSON)
                .body(ApiResponse.ok("GS Vision API is running", info));
    }

    /**
     * Public health check endpoint used by Render and uptime monitors.
     */
    @GetMapping(value = "/health", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ApiResponse<Map<String, Object>>> health() {
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("status", "UP");
        status.put("service", "GS Vision API");
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_JSON)
                .body(ApiResponse.ok("Service is healthy", status));
    }
}
