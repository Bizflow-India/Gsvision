package gs_vision.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ClaimCreateRequest {

    private String lotId;
    private String qrId;
    private String qrToken;

    @NotNull(message = "Claimed quantity is required")
    @Min(value = 1, message = "Claimed quantity must be at least 1")
    private Integer claimedQuantity;

    @NotBlank(message = "Defect category is required")
    private String defectCategory;

    @NotBlank(message = "Issue description is required")
    private String issueDescription;

    private List<String> supportingImages;

    private String contactPerson;
    private String contactPhone;
    private String contactEmail;
}
