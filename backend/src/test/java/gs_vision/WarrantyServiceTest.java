package gs_vision;

import gs_vision.model.SystemSettings;
import gs_vision.repository.SystemSettingsRepository;
import gs_vision.service.WarrantyService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

class WarrantyServiceTest {

    private WarrantyService warrantyService;
    private SystemSettingsRepository settingsRepository;

    @BeforeEach
    void setUp() {
        settingsRepository = Mockito.mock(SystemSettingsRepository.class);
        when(settingsRepository.getSettings()).thenReturn(
                SystemSettings.builder()
                        .expiringSoonThresholdDays(30)
                        .build()
        );
        warrantyService = new WarrantyService(settingsRepository);
    }

    @Test
    void testWarrantyCalculation1Year() {
        // Sale Date: 2026-11-26, 1 Year -> Expiry Date: 2027-11-25
        String expiry = warrantyService.calculateExpiryDate("2026-11-26", 1);
        assertEquals("2027-11-25", expiry);
    }

    @Test
    void testWarrantyCalculation2Years() {
        // Sale Date: 2026-11-26, 2 Years -> Expiry Date: 2028-11-25
        String expiry = warrantyService.calculateExpiryDate("2026-11-26", 2);
        assertEquals("2028-11-25", expiry);
    }

    @Test
    void testWarrantyCalculation3Years() {
        // Sale Date: 2026-11-26, 3 Years -> Expiry Date: 2029-11-25
        String expiry = warrantyService.calculateExpiryDate("2026-11-26", 3);
        assertEquals("2029-11-25", expiry);
    }

    @Test
    void testEvaluateStatusVoid() {
        String status = warrantyService.evaluateWarrantyStatus("2029-11-25", "VOID");
        assertEquals("VOID", status);
    }

    @Test
    void testEvaluateStatusExpired() {
        // An expiry date in the past
        String status = warrantyService.evaluateWarrantyStatus("2020-01-01", "ACTIVE");
        assertEquals("EXPIRED", status);
    }
}
