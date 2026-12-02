package gs_vision.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductQrCode {
    private String qrId;                // Unique Batch QR ID e.g. "GS-QR-202611-00001"
    private String qrToken;             // Unique cryptographic UUID token for public QR scanning
    private String productId;           // Linked CCTV product ID
    private String productName;         // Product name
    private String productModel;        // Product model number
    private String qrCodeDataUrl;       // Base64 PNG data URL for direct sticker printing/rendering
    
    // Batch Stock Quantities
    @Builder.Default
    private int totalQuantity = 1;      // Total units in this batch (e.g. 100)
    @Builder.Default
    private int allocatedQuantity = 0;  // Units allocated to dealers so far
    @Builder.Default
    private int availableQuantity = 1;  // Units remaining available for allocation
    
    @Builder.Default
    private String status = "UNALLOCATED"; // "UNALLOCATED", "PARTIALLY_ALLOCATED", "ALLOCATED" (or "FULLY_ALLOCATED"), "VOID"
    private String batchId;             // Batch generation run ID e.g. "BATCH-20261128-001"
    private String notes;               // Optional batch notes

    // Historical / Snapshot fields (retained for backward compatibility)
    private String dealerId;
    private String dealerName;
    private String lotId;
    private String lotNumber;
    private String allocationDate;      // YYYY-MM-DD
    private Integer warrantyDurationYears;
    private String warrantyStartDate;   // YYYY-MM-DD
    private String warrantyExpiryDate;  // YYYY-MM-DD
    private String warrantyStatus;      // ACTIVE, EXPIRING_SOON, EXPIRED, VOID

    private String createdAt;
    private String updatedAt;
    private String allocatedAt;
    private String createdBy;
}
