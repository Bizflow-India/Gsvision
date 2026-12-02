import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import jsQR from 'jsqr';

export interface QrCameraSession {
  stop: () => Promise<void>;
  setZoom: (zoom: number) => Promise<void>;
}

interface StartQrCameraOptions {
  elementId: string;
  preferredDeviceId?: string;
  initialZoom?: number;
  onDecode: (decodedText: string) => void;
}

/**
 * Multi-pass jsQR decoder optimized for thermal-printed QR codes viewed on
 * laptop webcams under indoor/dim/uneven lighting:
 * 1) Raw RGB decode
 * 2) Auto-levels contrast stretch (5th..95th percentile -> 0..255)
 * 3) Integral-image local adaptive thresholding (handles shadows & paper curl)
 * 4) Horizontal mirror flip pass (for mirrored laptop webcams)
 */
const decodeCanvasWithMultiPassJsQr = (
  raw: Uint8ClampedArray,
  w: number,
  h: number
): string | null => {
  // Pass 1: Raw frame
  const direct = jsQR(raw, w, h, { inversionAttempts: 'attemptBoth' });
  if (direct?.data) return direct.data;

  // Build grayscale luminance & histogram once
  const pixelCount = w * h;
  const lum = new Uint8Array(pixelCount);
  const hist = new Uint32Array(256);
  for (let i = 0, p = 0; i < pixelCount; i++, p += 4) {
    const l = (raw[p] * 77 + raw[p + 1] * 150 + raw[p + 2] * 29) >> 8;
    lum[i] = l;
    hist[l]++;
  }

  // Pass 2: Auto-levels contrast stretch
  let acc = 0;
  let low = 0;
  let high = 255;
  const lowTarget = pixelCount * 0.05;
  const highTarget = pixelCount * 0.95;
  for (let k = 0; k < 256; k++) {
    acc += hist[k];
    if (acc <= lowTarget) low = k;
    if (acc <= highTarget) high = k;
  }

  const range = Math.max(1, high - low);
  const stretched = new Uint8ClampedArray(raw.length);
  for (let i = 0, p = 0; i < pixelCount; i++, p += 4) {
    const v = Math.max(0, Math.min(255, Math.round(((lum[i] - low) * 255) / range)));
    stretched[p] = v;
    stretched[p + 1] = v;
    stretched[p + 2] = v;
    stretched[p + 3] = 255;
  }

  const stretchedHit = jsQR(stretched, w, h, { inversionAttempts: 'attemptBoth' });
  if (stretchedHit?.data) return stretchedHit.data;

  // Pass 3: Fast integral-image adaptive local mean thresholding
  const integral = new Int32Array((w + 1) * (h + 1));
  for (let y = 1; y <= h; y++) {
    let rowSum = 0;
    const lumRow = (y - 1) * w;
    const curRow = y * (w + 1);
    const prevRow = (y - 1) * (w + 1);
    for (let x = 1; x <= w; x++) {
      rowSum += lum[lumRow + (x - 1)];
      integral[curRow + x] = integral[prevRow + x] + rowSum;
    }
  }

  const binary = new Uint8ClampedArray(raw.length);
  const radius = Math.max(8, Math.round(w / 24));
  for (let y = 0; y < h; y++) {
    const y1 = Math.max(0, y - radius);
    const y2 = Math.min(h - 1, y + radius);
    const rowOff = y * w;
    const iRow1 = y1 * (w + 1);
    const iRow2 = (y2 + 1) * (w + 1);
    for (let x = 0; x < w; x++) {
      const x1 = Math.max(0, x - radius);
      const x2 = Math.min(w - 1, x + radius);
      const count = (x2 - x1 + 1) * (y2 - y1 + 1);
      const sum =
        integral[iRow2 + (x2 + 1)] -
        integral[iRow1 + (x2 + 1)] -
        integral[iRow2 + x1] +
        integral[iRow1 + x1];
      const mean = sum / count;
      const v = lum[rowOff + x] < mean - 6 ? 0 : 255;
      const p = (rowOff + x) * 4;
      binary[p] = v;
      binary[p + 1] = v;
      binary[p + 2] = v;
      binary[p + 3] = 255;
    }
  }

  const adaptiveHit = jsQR(binary, w, h, { inversionAttempts: 'attemptBoth' });
  if (adaptiveHit?.data) return adaptiveHit.data;

  // Pass 4: Horizontally mirrored fallback for mirrored webcams
  const mirrored = new Uint8ClampedArray(binary.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const srcP = (y * w + (w - 1 - x)) * 4;
      const dstP = (y * w + x) * 4;
      mirrored[dstP] = binary[srcP];
      mirrored[dstP + 1] = binary[srcP + 1];
      mirrored[dstP + 2] = binary[srcP + 2];
      mirrored[dstP + 3] = 255;
    }
  }

  const mirroredHit = jsQR(mirrored, w, h, { inversionAttempts: 'attemptBoth' });
  return mirroredHit?.data || null;
};

/**
 * Starts a QR-only camera scanner focused strictly on the centered QR box,
 * pairing html5-qrcode with a multi-pass adaptive-contrast jsQR + BarcodeDetector
 * center-crop pipeline for reliable scanning on laptop webcams.
 */
export const startFocusedQrCamera = async ({
  elementId,
  preferredDeviceId,
  initialZoom = 1,
  onDecode,
}: StartQrCameraOptions): Promise<{
  session: QrCameraSession;
  cameras: Array<{ id: string; label: string }>;
  activeCameraId: string;
}> => {
  const devices = await Html5Qrcode.getCameras();
  if (!devices || devices.length === 0) {
    throw new Error('No camera hardware detected. Use USB barcode scanner or manual entry.');
  }

  const chosenCamera =
    (preferredDeviceId && devices.find((d) => d.id === preferredDeviceId)) ||
    (devices.length > 1
      ? devices.find(
          (d) =>
            d.label.toLowerCase().includes('back') ||
            d.label.toLowerCase().includes('rear') ||
            d.label.toLowerCase().includes('environment')
        ) || devices[0]
      : devices[0]);

  const html5QrCode = new Html5Qrcode(elementId, {
    formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
    useBarCodeDetectorIfSupported: true,
    verbose: false,
  });

  const qrboxFn = (viewfinderWidth: number, viewfinderHeight: number) => {
    const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
    const size = Math.max(150, Math.min(260, Math.floor(minEdge * 0.68)));
    return { width: size, height: size };
  };

  try {
    await html5QrCode.start(
      chosenCamera.id,
      {
        fps: 15,
        disableFlip: false,
        qrbox: qrboxFn,
        videoConstraints: {
          deviceId: { exact: chosenCamera.id },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      },
      (decodedText) => onDecode(decodedText),
      () => {}
    );
  } catch {
    await html5QrCode.start(
      chosenCamera.id,
      {
        fps: 12,
        disableFlip: false,
        qrbox: qrboxFn,
      },
      (decodedText) => onDecode(decodedText),
      () => {}
    );
  }

  let currentZoom = initialZoom;
  let hardwareZoomSupported = false;

  try {
    const capabilities = html5QrCode.getRunningTrackCapabilities() as any;
    if (
      capabilities?.focusMode &&
      Array.isArray(capabilities.focusMode) &&
      capabilities.focusMode.includes('continuous')
    ) {
      await html5QrCode.applyVideoConstraints({ advanced: [{ focusMode: 'continuous' } as any] });
    }
    if (capabilities?.zoom) {
      hardwareZoomSupported = true;
    }
  } catch {
    // Optional camera capability; ignore on webcams without focus/zoom API
  }

  const applyZoom = async (zoom: number) => {
    currentZoom = zoom;
    const container = document.getElementById(elementId);
    const videoEl = container?.querySelector('video') as HTMLVideoElement | null;

    if (hardwareZoomSupported) {
      try {
        const caps = html5QrCode.getRunningTrackCapabilities() as any;
        const minZ = caps?.zoom?.min ?? 1;
        const maxZ = caps?.zoom?.max ?? 3;
        const clamped = Math.min(maxZ, Math.max(minZ, zoom));
        await html5QrCode.applyVideoConstraints({ advanced: [{ zoom: clamped } as any] });
        if (videoEl) {
          videoEl.style.transform = '';
        }
        return;
      } catch {
        // Fallback to synchronized digital zoom + center crop
      }
    }

    if (videoEl) {
      videoEl.style.transform = zoom > 1 ? `scale(${zoom})` : '';
      videoEl.style.transformOrigin = 'center center';
      videoEl.style.transition = 'transform 150ms ease-out';
    }
  };

  await applyZoom(initialZoom);

  // High-speed center-QR multi-pass jsQR + native BarcodeDetector loop
  let detectorInterval: number | null = null;
  let detecting = false;
  const BarcodeDetectorCtor = (window as any).BarcodeDetector;
  let nativeDetector: any = null;
  if (BarcodeDetectorCtor) {
    try {
      nativeDetector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
    } catch {
      nativeDetector = null;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 360;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  detectorInterval = window.setInterval(async () => {
    if (detecting || !html5QrCode.isScanning || !ctx) return;
    const videoEl = document.getElementById(elementId)?.querySelector('video') as HTMLVideoElement | null;
    if (!videoEl || videoEl.readyState < 2 || !videoEl.videoWidth || !videoEl.videoHeight) return;

    detecting = true;
    try {
      const vw = videoEl.videoWidth;
      const vh = videoEl.videoHeight;
      const effectiveScale = hardwareZoomSupported ? 1 : Math.max(1, currentZoom);
      const baseSquare = Math.min(vw, vh) * 0.72;
      const cropSize = Math.max(120, baseSquare / effectiveScale);
      const sx = Math.max(0, (vw - cropSize) / 2);
      const sy = Math.max(0, (vh - cropSize) / 2);

      ctx.drawImage(videoEl, sx, sy, cropSize, cropSize, 0, 0, canvas.width, canvas.height);

      // Try multi-pass jsQR (raw, auto-levels, adaptive threshold, mirrored)
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const jsQrDecoded = decodeCanvasWithMultiPassJsQr(imgData.data, canvas.width, canvas.height);
      if (jsQrDecoded) {
        onDecode(jsQrDecoded);
        return;
      }

      // Also try native BarcodeDetector if supported
      if (nativeDetector) {
        const results = await nativeDetector.detect(canvas);
        if (results && results.length > 0 && results[0]?.rawValue) {
          onDecode(results[0].rawValue);
        }
      }
    } catch {
      // Ignore single-frame decoding errors
    } finally {
      detecting = false;
    }
  }, 140);

  const stop = async () => {
    if (detectorInterval !== null) {
      window.clearInterval(detectorInterval);
      detectorInterval = null;
    }
    try {
      if (html5QrCode.isScanning) {
        await html5QrCode.stop();
      }
      html5QrCode.clear();
    } catch (e) {
      console.warn('Error stopping scanner:', e);
    }
  };

  return {
    session: { stop, setZoom: applyZoom },
    cameras: devices.map((d, idx) => ({ id: d.id, label: d.label || `Camera ${idx + 1}` })),
    activeCameraId: chosenCamera.id,
  };
};
