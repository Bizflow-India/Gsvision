package gs_vision.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Product {
    private String productId;
    private String productCode;
    private String name;
    private String category;
    private String modelNumber;
    private String description;
    private Map<String, String> specifications;
    private String imageUrl;
    @Builder.Default
    private int defaultWarrantyYears = 1;
    @Builder.Default
    private boolean active = true;
    private int totalLotsCreated;
    private int totalUnitsSold;
    private String createdAt;
    private String updatedAt;
}
