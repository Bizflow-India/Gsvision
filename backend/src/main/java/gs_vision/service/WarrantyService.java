package gs_vision.service;

import gs_vision.model.SystemSettings;
import gs_vision.repository.SystemSettingsRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;

@Slf4j
@Service
public class WarrantyService {

    public static final ZoneId DEFAULT_ZONE = ZoneId.of("Asia/Kolkata");
    public static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    private final SystemSettingsRepository settingsRepository;

    public WarrantyService(SystemSettingsRepository settingsRepository) {
        this.settingsRepository = settingsRepository;
    }

    /**
     * Fetches the configured "expiring soon" threshold once for batch/list evaluations.
     */
    public int getExpiringSoonThresholdDays() {
        SystemSettings settings = settingsRepository.getSettings();
        return settings.getExpiringSoonThresholdDays();
    }

    /**
     * Calculates Warranty Expiry Date:
     * Warranty Expiry Date = Sale Date + Warranty Years - 1 Day
     */
    public String calculateExpiryDate(String saleDateStr, int warrantyYears) {
        LocalDate saleDate = LocalDate.parse(saleDateStr, DATE_FORMATTER);
        LocalDate expiryDate = saleDate.plusYears(warrantyYears).minusDays(1);
        return expiryDate.format(DATE_FORMATTER);
    }

    /**
     * Evaluates dynamic warranty status based on current date in Asia/Kolkata.
     */
    public String evaluateWarrantyStatus(String expiryDateStr, String currentStatus) {
        if ("VOID".equalsIgnoreCase(currentStatus)) {
            return "VOID";
        }
        LocalDate today = LocalDate.now(DEFAULT_ZONE);
        LocalDate expiryDate = LocalDate.parse(expiryDateStr, DATE_FORMATTER);
        if (today.isAfter(expiryDate)) {
            return "EXPIRED";
        }
        return evaluateWarrantyStatus(expiryDateStr, currentStatus, getExpiringSoonThresholdDays());
    }

    /**
     * Evaluates dynamic warranty status using a pre-fetched threshold to avoid N+1 Firestore reads in loops.
     */
    public String evaluateWarrantyStatus(String expiryDateStr, String currentStatus, int thresholdDays) {
        if ("VOID".equalsIgnoreCase(currentStatus)) {
            return "VOID";
        }

        LocalDate today = LocalDate.now(DEFAULT_ZONE);
        LocalDate expiryDate = LocalDate.parse(expiryDateStr, DATE_FORMATTER);

        if (today.isAfter(expiryDate)) {
            return "EXPIRED";
        }

        long daysUntilExpiry = ChronoUnit.DAYS.between(today, expiryDate);
        if (daysUntilExpiry <= thresholdDays) {
            return "EXPIRING_SOON";
        }

        return "ACTIVE";
    }

    /**
     * Returns remaining days until warranty expiry
     */
    public long getDaysRemaining(String expiryDateStr) {
        LocalDate today = LocalDate.now(DEFAULT_ZONE);
        LocalDate expiryDate = LocalDate.parse(expiryDateStr, DATE_FORMATTER);
        long days = ChronoUnit.DAYS.between(today, expiryDate);
        return Math.max(0, days);
    }
}
