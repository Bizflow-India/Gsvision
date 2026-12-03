package gs_vision.service;

import com.google.cloud.firestore.Firestore;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.UserRecord;
import gs_vision.model.UserAccount;
import gs_vision.repository.UserRepository;
import gs_vision.security.JwtTokenProvider;
import gs_vision.security.UserPrincipal;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.bcrypt.BCrypt;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ExecutionException;

@Slf4j
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final ActivityLogService activityLogService;
    private final Firestore firestore;
    private final JwtTokenProvider jwtTokenProvider;

    public AuthService(UserRepository userRepository,
                       ActivityLogService activityLogService,
                       Firestore firestore,
                       JwtTokenProvider jwtTokenProvider) {
        this.userRepository = userRepository;
        this.activityLogService = activityLogService;
        this.firestore = firestore;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    public Map<String, Object> getCurrentUserProfile(UserPrincipal principal) {
        Map<String, Object> profile = new HashMap<>();
        profile.put("uid", principal.getUid());
        profile.put("email", principal.getEmail());
        profile.put("name", principal.getName());
        profile.put("role", principal.getRole());
        profile.put("active", principal.isActive());
        return profile;
    }

    public Map<String, Object> getCurrentUserProfile(UserAccount user) {
        Map<String, Object> profile = new HashMap<>();
        profile.put("uid", user.getUid());
        profile.put("email", user.getEmail());
        profile.put("name", user.getName());
        profile.put("role", user.getRole());
        profile.put("active", user.isActive());
        return profile;
    }

    public boolean isSetupRequired() {
        try {
            return firestore.collection("users").whereEqualTo("role", "SUPER_ADMIN").limit(1).get().get().isEmpty();
        } catch (Exception e) {
            log.warn("Failed to check setup status from Firestore: {}", e.getMessage());
            return false;
        }
    }

    public Map<String, String> setupInitialSuperAdmin(String email, String password, String name) {
        try {
            // Verify if an admin already exists to prevent multiple initializations
            if (!isSetupRequired()) {
                throw new IllegalStateException("Initial Super Admin has already been configured. Use standard administrator login.");
            }

            String normalizedEmail = email.trim().toLowerCase();
            String passwordHash = BCrypt.hashpw(password, BCrypt.gensalt(10));

            UserRecord userRecord;
            String uid;
            try {
                userRecord = FirebaseAuth.getInstance().getUserByEmail(normalizedEmail);
                uid = userRecord.getUid();
                log.info("Super admin account already in Firebase Auth: {}", normalizedEmail);
            } catch (Exception e) {
                try {
                    UserRecord.CreateRequest request = new UserRecord.CreateRequest()
                            .setEmail(normalizedEmail)
                            .setPassword(password)
                            .setDisplayName(name)
                            .setDisabled(false);
                    userRecord = FirebaseAuth.getInstance().createUser(request);
                    uid = userRecord.getUid();
                    log.info("Created first Super Admin in Firebase Auth: UID {}", uid);
                } catch (Exception ex) {
                    uid = "admin-" + System.currentTimeMillis();
                }
            }

            UserAccount userAccount = UserAccount.builder()
                    .uid(uid)
                    .email(normalizedEmail)
                    .name(name)
                    .role("SUPER_ADMIN")
                    .passwordHash(passwordHash)
                    .active(true)
                    .createdAt(Instant.now().toString())
                    .updatedAt(Instant.now().toString())
                    .build();

            userRepository.save(userAccount);

            activityLogService.log("INITIAL_ADMIN_SETUP", "USER", uid, "SYSTEM",
                    "Initialized primary Company Super Admin: " + normalizedEmail, null);

            return Map.of("status", "SUCCESS", "uid", uid, "email", normalizedEmail, "role", "SUPER_ADMIN");
        } catch (Exception e) {
            log.error("Failed to setup initial admin: {}", e.getMessage());
            return Map.of("status", "ERROR", "message", e.getMessage());
        }
    }

    public Map<String, Object> login(String identifier, String password) throws Exception {
        if (identifier == null || identifier.trim().isEmpty() || password == null || password.trim().isEmpty()) {
            throw new IllegalArgumentException("Administrator email/identifier and password are required.");
        }

        String raw = identifier.trim().toLowerCase();
        String normalizedEmail = raw.contains("@") ? raw : raw + "@gsvision.com";

        // Look up administrator first to avoid an extra Firestore setup check on normal logins
        Optional<UserAccount> userOpt = userRepository.findByEmail(normalizedEmail);
        if (userOpt.isEmpty() && !raw.equals(normalizedEmail)) {
            userOpt = userRepository.findByEmail(raw);
        }

        // If no user matched and the system has not been initialized yet, auto-bootstrap the first Super Admin
        if (userOpt.isEmpty() && isSetupRequired()) {
            log.info("System uninitialized. Auto-bootstrapping first Super Admin for: {}", normalizedEmail);
            String displayName = raw.equals("admin") ? "GS Vision Super Admin" : raw;
            String passwordHash = BCrypt.hashpw(password, BCrypt.gensalt(10));

            String uid;
            try {
                UserRecord record = FirebaseAuth.getInstance().getUserByEmail(normalizedEmail);
                uid = record.getUid();
            } catch (Exception e) {
                try {
                    UserRecord.CreateRequest createReq = new UserRecord.CreateRequest()
                            .setEmail(normalizedEmail)
                            .setPassword(password)
                            .setDisplayName(displayName);
                    UserRecord record = FirebaseAuth.getInstance().createUser(createReq);
                    uid = record.getUid();
                } catch (Exception ex) {
                    uid = "admin-" + System.currentTimeMillis();
                }
            }

            UserAccount newAdmin = UserAccount.builder()
                    .uid(uid)
                    .email(normalizedEmail)
                    .name(displayName)
                    .role("SUPER_ADMIN")
                    .passwordHash(passwordHash)
                    .active(true)
                    .createdAt(Instant.now().toString())
                    .updatedAt(Instant.now().toString())
                    .build();

            userRepository.save(newAdmin);
            activityLogService.log("INITIAL_ADMIN_SETUP", "USER", uid, "SYSTEM",
                    "Initialized primary Company Super Admin: " + normalizedEmail, null);

            String token = jwtTokenProvider.generateToken(newAdmin);
            Map<String, Object> resp = new HashMap<>();
            resp.put("token", token);
            resp.put("user", getCurrentUserProfile(newAdmin));
            return resp;
        }

        if (userOpt.isEmpty()) {
            throw new IllegalArgumentException("Invalid company administrator credentials.");
        }

        UserAccount user = userOpt.get();

        if (!user.isActive()) {
            throw new IllegalStateException("Company administrator account is deactivated.");
        }

        // Verify password
        if (user.getPasswordHash() != null && !user.getPasswordHash().isEmpty()) {
            if (!BCrypt.checkpw(password, user.getPasswordHash())) {
                throw new IllegalArgumentException("Invalid company administrator credentials.");
            }
        } else {
            // Upgrade legacy account without hash
            user.setPasswordHash(BCrypt.hashpw(password, BCrypt.gensalt(10)));
            user.setUpdatedAt(Instant.now().toString());
            userRepository.save(user);
        }

        String token = jwtTokenProvider.generateToken(user);

        activityLogService.log("ADMIN_LOGIN", "USER", user.getUid(), user.getEmail(),
                "Company Administrator signed in successfully", null);

        Map<String, Object> resp = new HashMap<>();
        resp.put("token", token);
        resp.put("user", getCurrentUserProfile(user));
        return resp;
    }
}
