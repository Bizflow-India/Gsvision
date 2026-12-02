package gs_vision.dto.request;

import jakarta.validation.constraints.Max;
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
public class LotAllocationRequest {

    @NotBlank(message = "Dealer ID is required")
    private String dealerId;

    @NotBlank(message = "Product ID is required")
    private String productId;

    @NotNull(message = "Expected allocation quantity is required")
    @Min(value = 1, message = "Quantity must be at least 1 unit")
    private Integer quantity;

    @NotNull(message = "Warranty duration is required")
    @Min(value = 1, message = "Warranty duration must be 1, 2, or 3 years")
    @Max(value = 3, message = "Warranty duration must be 1, 2, or 3 years")
    private Integer warrantyDurationYears;

    @NotBlank(message = "Allocation date is required (YYYY-MM-DD)")
    private String allocationDate;

    // Common Batch QR identification
    private String batchQrId;     // e.g. "GS-QR-202611-00001"
    private String batchQrToken;  // UUID token of the batch QR

    private Integer scannedCount; // Total verified scans in session
    private List<String> scannedQrTokens; // Optional list of scanned codes / tokens

    private String invoiceNumber;
    private String notes;
    private String manualAdjustmentReason;
}
