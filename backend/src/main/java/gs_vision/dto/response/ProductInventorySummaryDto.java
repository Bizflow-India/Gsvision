package gs_vision.dto.response;

import gs_vision.model.ProductQrCode;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductInventorySummaryDto {
    private String productId;
    private String productCode;
    private String productName;
    private String productModel;
    private String category;
    private String imageUrl;
    @Builder.Default
    private int defaultWarrantyYears = 1;

    // Common Batch QR Details
    private String commonQrId;
    private String commonQrToken;
    private String commonQrDataUrl;
    private String primaryBatchId;

    // Aggregated Quantities across all batches for this product type
    private int totalQuantity;
    private int allocatedQuantity;
    private int availableQuantity;
    private double allocationPercentage;

    // Status: UNALLOCATED, PARTIALLY_ALLOCATED, ALLOCATED, NOT_GENERATED
    private String status;

    // Number of batches and batch list
    private int batchCount;
    @Builder.Default
    private List<ProductQrCode> batches = new ArrayList<>();

    private String lastGeneratedAt;
}
