package gs_vision.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductWarranty {
    private String warrantyId;          // Unique Warranty ID e.g. "WAR-<UUID>"
    private String batchQrId;           // Reference to ProductQrCode.qrId
    private String batchQrToken;        // Reference to ProductQrCode.qrToken
    private String qrId;                // Reference to ProductQrCode.qrId (alias)
    private String qrToken;             // Reference to ProductQrCode.qrToken (alias)
    private String productId;
    private String productName;
    private String productModel;
    private String dealerId;
    private String dealerName;
    private String lotId;               // Linked Lot Allocation ID
    private String lotNumber;
    private int quantity;               // Number of physical units covered under this dealer warranty
    private String allocationDate;      // YYYY-MM-DD
    private int warrantyDurationYears;  // 1, 2, or 3
    private String warrantyStartDate;   // YYYY-MM-DD
    private String warrantyExpiryDate;  // YYYY-MM-DD
    @Builder.Default
    private String warrantyStatus = "ACTIVE"; // ACTIVE, EXPIRING_SOON, EXPIRED, VOID
    private String voidReason;
    private String createdAt;
    private String updatedAt;
}
