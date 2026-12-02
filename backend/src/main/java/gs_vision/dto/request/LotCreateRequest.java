package gs_vision.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LotCreateRequest {

    @NotBlank(message = "Dealer ID is required")
    private String dealerId;

    @NotBlank(message = "Product ID is required")
    private String productId;

    @NotNull(message = "Quantity is required")
    @Min(value = 1, message = "Quantity must be at least 1 unit")
    private Integer quantity;

    @NotBlank(message = "Sale date is required (YYYY-MM-DD)")
    private String saleDate;

    @NotNull(message = "Warranty duration is required")
    @Min(value = 1, message = "Warranty duration must be 1, 2, or 3 years")
    @Max(value = 3, message = "Warranty duration must be 1, 2, or 3 years")
    private Integer warrantyDurationYears;

    private String invoiceNumber;
    private String notes;
}
