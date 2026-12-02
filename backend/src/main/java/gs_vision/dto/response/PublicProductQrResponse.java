package gs_vision.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PublicProductQrResponse {
    private String qrId;
    private String qrToken;
    private String productId;
    private String productName;
    private String productModel;
    private String status; // "UNALLOCATED" or "ALLOCATED"

    // If UNALLOCATED
    private String statusMessage; // e.g. "Authentic GS Vision CCTV Product. Not yet allocated to dealer. Warranty not started."

    // If ALLOCATED
    private String dealerName;
    private String lotNumber;
    private String allocationDate;
    private String warrantyStartDate;
    private String warrantyExpiryDate;
    private Integer warrantyDurationYears;
    private String warrantyStatus; // ACTIVE, EXPIRING_SOON, EXPIRED, VOID
    private Long daysRemaining;

    // GS Vision support details
    private String companyName;
    private String supportPhone;
    private String supportEmail;
}
