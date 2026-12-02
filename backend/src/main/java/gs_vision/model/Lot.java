package gs_vision.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Lot {
    private String lotId;
    private String lotNumber;
    private String dealerId;
    private String dealerName;
    private String dealerPhone;
    private String productId;
    private String productName;
    private String productModel;
    private int quantity;
    private String saleDate; // YYYY-MM-DD
    private String allocationDate; // YYYY-MM-DD
    private int warrantyDurationYears; // 1, 2, or 3
    private String warrantyStartDate; // YYYY-MM-DD
    private String warrantyExpiryDate; // YYYY-MM-DD
    private String warrantyStatus; // ACTIVE, EXPIRING_SOON, EXPIRED, VOID
    
    // Batch QR reference
    private String batchQrId;    // e.g. "GS-QR-202611-00001"
    private String batchQrToken; // UUID token of the common batch QR
    private String qrToken;      // legacy common QR token (alias for batchQrToken)
    private String qrCodeDataUrl;// Base64 data URL
    private List<String> qrIds;  // list containing batchQrId or legacy individual IDs
    private List<String> qrTokens;

    @Builder.Default
    private String status = "CONFIRMED"; // "CONFIRMED", "CANCELLED", "PENDING"
    private String invoiceNumber;
    private String notes;
    private String manualAdjustmentReason;
    private String createdBy;
    private String createdAt;
    private String updatedAt;
}
