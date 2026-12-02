package gs_vision.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Dealer {
    private String dealerId;
    private String dealerCode;
    private String name;
    private String companyName;
    private String email;
    private String mobile;
    private String gstNumber;
    private String address;
    private String city;
    private String state;
    private String pincode;
    @Builder.Default
    private String accountStatus = "ACTIVE"; // ACTIVE, INACTIVE
    private int totalLotsAllocated;
    private int totalUnitsReceived;
    private String createdAt;
    private String updatedAt;
}
