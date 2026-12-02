package gs_vision.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PublicLotQrResponse {
    private String qrId;
    private String status; // UNALLOCATED, ALLOCATED
    private String lotNumber;
    private String productId;
    private String productName;
    private String productModel;
    private String dealerName;
    private int lotQuantity;
    private String saleDate;
    private String warrantyStartDate;
    private String warrantyExpiryDate;
    private int warrantyDurationYears;
    private String warrantyStatus; // ACTIVE, EXPIRING_SOON, EXPIRED, VOID
    private long daysRemaining;
    private String companyName;
    private String supportPhone;
    private String supportEmail;
}
