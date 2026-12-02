package gs_vision;

import gs_vision.service.QrCodeService;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class QrCodeServiceTest {

    private final QrCodeService qrCodeService = new QrCodeService();

    @Test
    void testGenerateQrCodePng() {
        byte[] png = qrCodeService.generateQrCodePng("https://gsvision.com/scan/test-lot-token", 300, 300);
        assertNotNull(png);
        assertTrue(png.length > 0);
        // PNG header signature: 0x89 'P' 'N' 'G'
        assertEquals((byte) 0x89, png[0]);
        assertEquals((byte) 'P', png[1]);
        assertEquals((byte) 'N', png[2]);
        assertEquals((byte) 'G', png[3]);
    }

    @Test
    void testGenerateQrDataUrl() {
        String dataUrl = qrCodeService.generateQrDataUrl("https://gsvision.com/scan/test-lot-token");
        assertNotNull(dataUrl);
        assertTrue(dataUrl.startsWith("data:image/png;base64,"));
    }
}
