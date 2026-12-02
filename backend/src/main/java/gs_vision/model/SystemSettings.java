package gs_vision.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SystemSettings {
    @Builder.Default
    private String id = "general";
    @Builder.Default
    private String companyName = "GS Vision";
    @Builder.Default
    private String supportEmail = "support@gsvision.com";
    @Builder.Default
    private String supportPhone = "+91 98765 43210";
    @Builder.Default
    private String companyAddress = "GS Vision Commercial Hub, Electronics Market, Mumbai - 400001";
    @Builder.Default
    private int defaultWarrantyYears = 1;
    @Builder.Default
    private int expiringSoonThresholdDays = 30;
    @Builder.Default
    private String scanBaseUrl = "http://localhost:5173/scan/";
    private String updatedAt;
}
