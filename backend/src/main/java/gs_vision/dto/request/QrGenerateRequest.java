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
public class QrGenerateRequest {

    @NotBlank(message = "Product ID is required")
    private String productId;

    @NotNull(message = "Quantity of QR codes to generate is required")
    @Min(value = 1, message = "Must generate at least 1 QR code")
    @Max(value = 2000, message = "Maximum 2000 QR codes can be generated per batch")
    private Integer quantity;

    private String batchNotes;
}
