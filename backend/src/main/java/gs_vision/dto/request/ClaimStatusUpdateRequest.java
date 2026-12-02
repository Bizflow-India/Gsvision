package gs_vision.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ClaimStatusUpdateRequest {

    @NotBlank(message = "Status is required")
    private String status; // SUBMITTED, UNDER_REVIEW, APPROVED, REJECTED, IN_REPAIR, RESOLVED

    private String adminRemarks;
    private String rejectionReason;
}
