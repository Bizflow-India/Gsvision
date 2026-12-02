package gs_vision.controller;

import gs_vision.dto.response.ApiResponse;
import gs_vision.security.UserPrincipal;
import gs_vision.service.AuthService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.concurrent.ExecutionException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getCurrentUser(
            @AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) {
            return ResponseEntity.status(401).body(ApiResponse.error("Not authenticated"));
        }
        Map<String, Object> profile = authService.getCurrentUserProfile(principal);
        return ResponseEntity.ok(ApiResponse.ok("Company Administrator profile retrieved successfully", profile));
    }

    @GetMapping("/setup-status")
    public ResponseEntity<ApiResponse<Map<String, Boolean>>> getSetupStatus() {
        boolean setupNeeded = authService.isSetupRequired();
        return ResponseEntity.ok(ApiResponse.ok("Setup status", Map.of("setupRequired", setupNeeded)));
    }

    @PostMapping("/setup-admin")
    public ResponseEntity<ApiResponse<Map<String, String>>> setupInitialAdmin(
            @RequestBody Map<String, String> request) {
        String email = request.get("email");
        String password = request.get("password");
        String name = request.getOrDefault("name", "Company Super Admin");

        if (email == null || password == null || password.length() < 6) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Valid email and password (min 6 characters) required."));
        }

        Map<String, String> result = authService.setupInitialSuperAdmin(email, password, name);
        if ("ERROR".equals(result.get("status"))) {
            return ResponseEntity.badRequest().body(ApiResponse.error(result.get("message")));
        }
        return ResponseEntity.ok(ApiResponse.ok("Initial Company Administrator setup complete", result));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<Map<String, Object>>> login(
            @RequestBody Map<String, String> request) {
        String identifier = request.get("email");
        if (identifier == null) {
            identifier = request.get("username");
        }
        String password = request.get("password");

        try {
            Map<String, Object> result = authService.login(identifier, password);
            return ResponseEntity.ok(ApiResponse.ok("Company Administrator authenticated successfully", result));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(ApiResponse.error("Authentication error: " + e.getMessage()));
        }
    }
}
