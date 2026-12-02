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
public class ActivityLog {
    private String logId;
    private String action; // LOT_CREATED, CLAIM_SUBMITTED, CLAIM_STATUS_UPDATED, DEALER_CREATED, PRODUCT_CREATED, SETTINGS_UPDATED
    private String entityType; // LOT, DEALER, PRODUCT, CLAIM, SETTINGS, USER
    private String entityId;
    private String performedBy;
    private String description;
    private Map<String, Object> details;
    private String timestamp;
}
