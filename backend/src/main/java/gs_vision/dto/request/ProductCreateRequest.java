package gs_vision.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductCreateRequest {

    private String productCode; // Optional: auto-generated if empty

    @NotBlank(message = "Product name is required")
    private String name;

    @NotBlank(message = "Category is required")
    private String category;

    @NotBlank(message = "Model number is required")
    private String modelNumber;

    private String description;
    private Map<String, String> specifications;
    private String imageUrl;

    @Builder.Default
    @Min(value = 1, message = "Default warranty must be at least 1 year")
    private int defaultWarrantyYears = 1;
}
