package gs_vision.dto.request;

import com.fasterxml.jackson.annotation.JsonAlias;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class QrScanValidateRequest {

    @JsonAlias({"scannedCode", "code", "token"})
    private String qrToken;

    private String scannedCode;

    private String expectedProductId;

    private String expectedBatchQrId;

    public String getEffectiveToken() {
        if (qrToken != null && !qrToken.isBlank()) {
            return qrToken.trim();
        }
        if (scannedCode != null && !scannedCode.isBlank()) {
            return scannedCode.trim();
        }
        return "";
    }
}
