package gs_vision.config;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.cloud.firestore.Firestore;
import com.google.cloud.firestore.FirestoreOptions;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;

@Slf4j
@Configuration
public class FirebaseConfig {

    @Value("${app.firebase.project-id:gsvision-120e5}")
    private String projectId;

    @Value("${app.firebase.credentials-path:}")
    private String credentialsPath;

    private final ResourceLoader resourceLoader;

    public FirebaseConfig(ResourceLoader resourceLoader) {
        this.resourceLoader = resourceLoader;
    }

    private GoogleCredentials resolveCredentials() throws IOException {
        // 1. Explicit path configured in application.properties or environment variable
        if (credentialsPath != null && !credentialsPath.trim().isEmpty()) {
            String path = credentialsPath.trim();
            log.info("Checking configured Firebase credentials path: {}", path);
            try {
                Resource resource = resourceLoader.getResource(path);
                if (resource.exists()) {
                    try (InputStream is = resource.getInputStream()) {
                        log.info("Successfully loaded Firebase credentials from: {}", path);
                        return GoogleCredentials.fromStream(is);
                    }
                }
            } catch (Exception ignored) {
            }

            File file = new File(path);
            if (file.exists()) {
                try (InputStream is = new FileInputStream(file)) {
                    log.info("Successfully loaded Firebase credentials from file: {}", file.getAbsolutePath());
                    return GoogleCredentials.fromStream(is);
                }
            }
            log.warn("Configured credentials path '{}' does not exist. Checking alternative locations...", path);
        }

        // 2. Standard convention locations (classpath and working directory)
        List<String> candidatePaths = List.of(
                "classpath:serviceAccountKey.json",
                "classpath:firebase-service-account.json",
                "serviceAccountKey.json",
                "firebase-service-account.json",
                "src/main/resources/serviceAccountKey.json"
        );

        for (String candidate : candidatePaths) {
            try {
                Resource resource = resourceLoader.getResource(candidate);
                if (resource.exists()) {
                    try (InputStream is = resource.getInputStream()) {
                        log.info("Auto-discovered Firebase credentials at: {}", candidate);
                        return GoogleCredentials.fromStream(is);
                    }
                }
            } catch (Exception ignored) {
            }

            File candidateFile = new File(candidate);
            if (candidateFile.exists()) {
                try (InputStream is = new FileInputStream(candidateFile)) {
                    log.info("Auto-discovered Firebase credentials at file: {}", candidateFile.getAbsolutePath());
                    return GoogleCredentials.fromStream(is);
                }
            }
        }

        // 3. Inline JSON via FIREBASE_SERVICE_ACCOUNT_JSON environment variable (cloud deployments)
        String inlineJson = System.getenv("FIREBASE_SERVICE_ACCOUNT_JSON");
        if (inlineJson != null && !inlineJson.trim().isEmpty()) {
            try (InputStream is = new ByteArrayInputStream(inlineJson.trim().getBytes(StandardCharsets.UTF_8))) {
                log.info("Loaded Firebase credentials from FIREBASE_SERVICE_ACCOUNT_JSON environment variable");
                return GoogleCredentials.fromStream(is);
            }
        }

        // 4. Environment variable GOOGLE_APPLICATION_CREDENTIALS
        String envCreds = System.getenv("GOOGLE_APPLICATION_CREDENTIALS");
        if (envCreds != null && !envCreds.trim().isEmpty()) {
            File envFile = new File(envCreds.trim());
            if (envFile.exists()) {
                try (InputStream is = new FileInputStream(envFile)) {
                    log.info("Loaded Firebase credentials from GOOGLE_APPLICATION_CREDENTIALS: {}", envCreds);
                    return GoogleCredentials.fromStream(is);
                }
            }
        }

        // 4. Fall back to Application Default Credentials (gcloud CLI or GCP metadata)
        try {
            return GoogleCredentials.getApplicationDefault();
        } catch (IOException e) {
            log.error("\n"
                    + "========================================================================================\n"
                    + "  [FIREBASE CONFIGURATION ERROR]\n"
                    + "  Google Application Default Credentials (ADC) were not found!\n"
                    + "\n"
                    + "  HOW TO FIX THIS:\n"
                    + "  1. Download your service account key JSON from Firebase Console:\n"
                    + "     Go to Firebase Console -> Project Settings -> Service accounts -> Generate new private key\n"
                    + "  2. Save it as 'serviceAccountKey.json' in 'backend/src/main/resources/'\n"
                    + "     OR set 'app.firebase.credentials-path' in application.properties\n"
                    + "     OR set environment variable in PowerShell:\n"
                    + "        $env:GOOGLE_APPLICATION_CREDENTIALS=\"C:\\path\\to\\serviceAccountKey.json\"\n"
                    + "  3. Or run Google Cloud CLI login: gcloud auth application-default login\n"
                    + "========================================================================================\n");
            throw e;
        }
    }

    @Bean
    public FirebaseApp firebaseApp() throws IOException {
        if (!FirebaseApp.getApps().isEmpty()) {
            return FirebaseApp.getInstance();
        }

        GoogleCredentials credentials = resolveCredentials();

        FirebaseOptions options = FirebaseOptions.builder()
                .setCredentials(credentials)
                .setProjectId(projectId)
                .build();

        return FirebaseApp.initializeApp(options);
    }

    @Bean(destroyMethod = "")
    public Firestore firestore(FirebaseApp firebaseApp) throws IOException {
        GoogleCredentials credentials = resolveCredentials();

        FirestoreOptions.Builder optionsBuilder = FirestoreOptions.newBuilder()
                .setCredentials(credentials)
                .setProjectId(projectId);

        String emulatorHost = System.getenv("FIRESTORE_EMULATOR_HOST");
        if (emulatorHost != null && !emulatorHost.isBlank()) {
            log.info("Connecting to Firestore Emulator at: {}", emulatorHost);
            optionsBuilder.setEmulatorHost(emulatorHost);
        }

        return optionsBuilder.build().getService();
    }
}
