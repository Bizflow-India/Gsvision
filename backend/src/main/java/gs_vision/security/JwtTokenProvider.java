package gs_vision.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import gs_vision.model.UserAccount;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

@Slf4j
@Component
public class JwtTokenProvider {

    private static final String SECRET = "GS_VISION_INTERNAL_COMPANY_MGMT_SECRET_KEY_2026_HMAC_SHA256";
    private static final long EXPIRATION_SECONDS = 7 * 24 * 3600; // 7 days
    private final ObjectMapper objectMapper = new ObjectMapper();

    public String generateToken(UserAccount user) {
        try {
            long now = Instant.now().getEpochSecond();
            long exp = now + EXPIRATION_SECONDS;

            Map<String, Object> header = new HashMap<>();
            header.put("alg", "HS256");
            header.put("typ", "JWT");

            Map<String, Object> claims = new HashMap<>();
            claims.put("sub", user.getUid());
            claims.put("email", user.getEmail());
            claims.put("role", user.getRole());
            claims.put("name", user.getName() != null ? user.getName() : "Company Admin");
            claims.put("iat", now);
            claims.put("exp", exp);

            String headerEncoded = Base64.getUrlEncoder().withoutPadding()
                    .encodeToString(objectMapper.writeValueAsBytes(header));
            String claimsEncoded = Base64.getUrlEncoder().withoutPadding()
                    .encodeToString(objectMapper.writeValueAsBytes(claims));

            String dataToSign = headerEncoded + "." + claimsEncoded;
            String signature = sign(dataToSign);

            return dataToSign + "." + signature;
        } catch (Exception e) {
            log.error("Failed to generate JWT token: {}", e.getMessage());
            throw new RuntimeException("Could not generate administrator token", e);
        }
    }

    public Map<String, Object> validateAndGetClaims(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 3) {
                return null;
            }

            String dataToSign = parts[0] + "." + parts[1];
            String expectedSignature = sign(dataToSign);

            if (!MessageDigest.isEqual(parts[2].getBytes(StandardCharsets.UTF_8), expectedSignature.getBytes(StandardCharsets.UTF_8))) {
                log.warn("Invalid JWT signature");
                return null;
            }

            byte[] claimsBytes = Base64.getUrlDecoder().decode(parts[1]);
            @SuppressWarnings("unchecked")
            Map<String, Object> claims = objectMapper.readValue(claimsBytes, Map.class);

            if (claims.containsKey("exp")) {
                long exp = ((Number) claims.get("exp")).longValue();
                if (Instant.now().getEpochSecond() > exp) {
                    log.warn("JWT token has expired");
                    return null;
                }
            }

            return claims;
        } catch (Exception e) {
            log.debug("JWT validation failed: {}", e.getMessage());
            return null;
        }
    }

    private String sign(String data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        SecretKeySpec secretKey = new SecretKeySpec(SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        mac.init(secretKey);
        byte[] rawHmac = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        return Base64.getUrlEncoder().withoutPadding().encodeToString(rawHmac);
    }
}
