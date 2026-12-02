package gs_vision.security;

import com.google.cloud.firestore.DocumentSnapshot;
import com.google.cloud.firestore.Firestore;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseToken;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Slf4j
@Component
public class FirebaseAuthFilter extends OncePerRequestFilter {

    private final Firestore firestore;
    private final JwtTokenProvider jwtTokenProvider;

    public FirebaseAuthFilter(Firestore firestore, JwtTokenProvider jwtTokenProvider) {
        this.firestore = firestore;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String token = null;
        String authHeader = request.getHeader("Authorization");

        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            token = authHeader.substring(7).trim();
        } else if (request.getParameter("token") != null && !request.getParameter("token").isBlank()) {
            token = request.getParameter("token").trim();
        }

        if (token != null && !token.isEmpty()) {
                // 1. First check if it is an internal backend JWT token
                java.util.Map<String, Object> jwtClaims = jwtTokenProvider.validateAndGetClaims(token);
                if (jwtClaims != null) {
                    String uid = (String) jwtClaims.get("sub");
                    String email = (String) jwtClaims.get("email");
                    String role = (String) jwtClaims.getOrDefault("role", "SUPER_ADMIN");
                    String name = (String) jwtClaims.getOrDefault("name", "Company Admin");

                    UserPrincipal principal = UserPrincipal.builder()
                            .uid(uid)
                            .email(email)
                            .name(name)
                            .role(role)
                            .active(true)
                            .build();

                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
                    authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authentication);

                    filterChain.doFilter(request, response);
                    return;
                }

                try {
                    // Standard Firebase ID Token verification
                    FirebaseToken decodedToken = FirebaseAuth.getInstance().verifyIdToken(token);
                    String uid = decodedToken.getUid();
                    String email = decodedToken.getEmail();

                    // Query Firestore 'users' collection to verify internal company role
                    DocumentSnapshot userDoc = firestore.collection("users").document(uid).get().get();

                    String role = "ADMIN";
                    String name = decodedToken.getName();
                    boolean active = true;

                    if (userDoc.exists()) {
                        if (userDoc.contains("role")) {
                            role = userDoc.getString("role");
                        }
                        if (userDoc.contains("name") && userDoc.getString("name") != null) {
                            name = userDoc.getString("name");
                        }
                        if (userDoc.contains("active")) {
                            Boolean docActive = userDoc.getBoolean("active");
                            if (docActive != null) {
                                active = docActive;
                            }
                        }
                    } else {
                        // Check if email matches company admin pattern
                        if (email != null && (email.toLowerCase().contains("admin") || email.endsWith("@gsvision.com"))) {
                            role = "SUPER_ADMIN";
                        } else {
                            log.warn("Access denied for non-admin user: {}", email);
                            response.sendError(HttpServletResponse.SC_FORBIDDEN, "Access restricted to GS Vision Company Administrators.");
                            return;
                        }
                    }

                    if (!active) {
                        log.warn("Blocked request for deactivated company user: {}", email);
                        response.sendError(HttpServletResponse.SC_FORBIDDEN, "Administrator account has been deactivated.");
                        return;
                    }

                    UserPrincipal principal = UserPrincipal.builder()
                            .uid(uid)
                            .email(email)
                            .name(name != null ? name : "Company Admin")
                            .role(role)
                            .active(active)
                            .build();

                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
                    authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authentication);

                } catch (Exception e) {
                    log.error("Authentication verification failed: {}", e.getMessage());
                    SecurityContextHolder.clearContext();
                }
            }

        filterChain.doFilter(request, response);
    }
}
