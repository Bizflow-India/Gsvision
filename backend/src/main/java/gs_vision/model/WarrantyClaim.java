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
public class WarrantyClaim {
    private String claimId;
    private String claimNumber;
    private String qrId; // Linked individual product QR ID
    private String qrToken; // Linked individual product QR token
    private String warrantyId; // Linked individual product warranty ID
    private String lotId;
    private String lotNumber;
    private String dealerId;
    private String dealerName;
    private String productId;
    private String productName;
    private int claimedQuantity;
    private String defectCategory;
    private String issueDescription;
    private List<String> supportingImages;
    private String contactPerson;
    private String contactPhone;
    private String contactEmail;
    @Builder.Default
    private String status = "SUBMITTED"; // SUBMITTED, UNDER_REVIEW, APPROVED, REJECTED, IN_REPAIR, RESOLVED
    private String adminRemarks;
    private String rejectionReason;
    private String createdAt;
    private String updatedAt;
    private String resolvedAt;
}
