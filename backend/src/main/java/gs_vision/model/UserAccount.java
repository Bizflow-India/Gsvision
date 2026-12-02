package gs_vision.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserAccount {
    private String uid;
    private String email;
    private String name;
    private String role; // SUPER_ADMIN or ADMIN
    private String passwordHash;
    @Builder.Default
    private boolean active = true;
    private String createdAt;
    private String updatedAt;
}
