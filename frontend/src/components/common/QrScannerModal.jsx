import React, { useEffect, useRef, useState } from 'react';
import {
  X, Camera, RefreshCw, AlertTriangle, CheckCircle2,
  ScanLine, SwitchCamera, StopCircle, Play, HelpCircle
} from 'lucide-react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

export default function QrScannerModal({ isOpen, onClose, onScanSuccess }) {
  const [cameras, setCameras] = useState([]);
  const [currentCameraIndex, setCurrentCameraIndex] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);

  const scannerRef = useRef(null);
  const elementId = 'gs-vision-qr-reader';

  useEffect(() => {
    if (isOpen) {
      initScanner();
    } else {
      stopScanner();
    }

    return () => {
      stopScanner();
    };
  }, [isOpen]);

  const initScanner = async () => {
    setIsInitializing(true);
    setCameraError(null);
    setPermissionDenied(false);

    try {
      // 1. Check if browser supports mediaDevices
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Your browser does not support camera access or you are running in an insecure context.');
      }

      // 2. Instantiate Html5Qrcode
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode(elementId, {
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
          verbose: false
        });
      }

      // 3. Query available video devices
      const devices = await Html5Qrcode.getCameras().catch((err) => {
        console.warn('Error fetching cameras list:', err);
        return [];
      });

      setCameras(devices);

      // 4. Start with rear camera facingMode if on mobile, or first device
      await startCamera(devices.length > 0 ? devices[0].id : { facingMode: 'environment' });
    } catch (err) {
      console.error('QR Scanner initialization error:', err);
      handleCameraError(err);
    } finally {
      setIsInitializing(false);
    }
  };

  const startCamera = async (cameraConfig) => {
    if (!scannerRef.current) return;

    try {
      setCameraError(null);

      // If already running, stop first
      if (scannerRef.current.isScanning) {
        await scannerRef.current.stop().catch(() => {});
      }

      const config = {
        fps: 12,
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0
      };

      await scannerRef.current.start(
        cameraConfig,
        config,
        (decodedText, decodedResult) => {
          // Success callback
          handleSuccess(decodedText, decodedResult);
        },
        (errorMessage) => {
          // Frame parse error (ignored per frame to avoid noise)
        }
      );

      setIsScanning(true);
    } catch (err) {
      console.error('Error starting camera stream:', err);
      handleCameraError(err);
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
      } catch (err) {
        console.warn('Error while stopping scanner:', err);
      } finally {
        setIsScanning(false);
      }
    }
  };

  const handleCameraError = (err) => {
    setIsScanning(false);
    const errString = String(err?.message || err);

    if (
      errString.includes('Permission') ||
      errString.includes('NotAllowedError') ||
      errString.includes('PermissionDeniedError')
    ) {
      setPermissionDenied(true);
      setCameraError(
        'Camera permission is required to scan the QR code. Please allow camera access in your browser address bar, or enter your product serial number manually.'
      );
    } else if (errString.includes('NotFoundError') || errString.includes('DevicesNotFoundError')) {
      setCameraError('No camera was detected on this device. Please connect a webcam or enter your serial number manually.');
    } else if (errString.includes('NotReadableError') || errString.includes('TrackStartError')) {
      setCameraError('Your camera is currently in use by another application or tab. Please close other camera apps and try again.');
    } else if (errString.includes('insecure context')) {
      setCameraError('Browser camera access requires HTTPS or localhost. Please open via localhost:5173 or HTTPS.');
    } else {
      setCameraError(`Camera initialization failed: ${errString || 'Unknown camera error'}. You can enter your serial number manually.`);
    }
  };

  const handleSuccess = async (decodedText, decodedResult) => {
    try {
      // Audio or haptic feedback if supported
      if (navigator.vibrate) {
        navigator.vibrate(100);
      }

      // Stop scanner immediately upon detection to avoid duplicate triggers
      await stopScanner();

      if (onScanSuccess) {
        onScanSuccess(decodedText, decodedResult);
      }
    } catch (err) {
      console.error('Error in scan success handler:', err);
    }
  };

  const handleSwitchCamera = async () => {
    if (cameras.length > 1) {
      const nextIndex = (currentCameraIndex + 1) % cameras.length;
      setCurrentCameraIndex(nextIndex);
      await startCamera(cameras[nextIndex].id);
    } else {
      // Toggle facing mode
      await startCamera({ facingMode: 'user' });
    }
  };

  const handleToggleScanning = async () => {
    if (isScanning) {
      await stopScanner();
    } else {
      const targetConfig = cameras.length > 0 ? cameras[currentCameraIndex].id : { facingMode: 'environment' };
      await startCamera(targetConfig);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
      <div className="bg-[#0B192C] border border-slate-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl text-slate-100 flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white">Scan Product Box QR Code</h3>
              <p className="text-[11px] text-slate-400">GS Vision Smart Security Verification</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Close scanner"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewfinder Section */}
        <div className="p-4 sm:p-6 flex flex-col items-center justify-center space-y-4">
          <div className="relative w-full max-w-[320px] aspect-square rounded-2xl overflow-hidden bg-black border-2 border-slate-700/80 shadow-inner flex items-center justify-center">
            {/* html5-qrcode DOM Target */}
            <div id={elementId} className="w-full h-full object-cover"></div>

            {/* Scanning Overlay & Laser Line (when scanning) */}
            {isScanning && !cameraError && (
              <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center p-6">
                {/* 4 Corner Markers */}
                <div className="w-full h-full relative border-2 border-transparent">
                  <div className="absolute top-0 left-0 w-8 h-8 border-t-3 border-l-3 border-sky-400 rounded-tl-lg"></div>
                  <div className="absolute top-0 right-0 w-8 h-8 border-t-3 border-r-3 border-sky-400 rounded-tr-lg"></div>
                  <div className="absolute bottom-0 left-0 w-8 h-8 border-b-3 border-l-3 border-sky-400 rounded-bl-lg"></div>
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b-3 border-r-3 border-sky-400 rounded-br-lg"></div>

                  {/* Animated Laser Scan Line */}
                  <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-sky-400 to-transparent shadow-[0_0_8px_rgba(56,189,248,0.8)] animate-pulse absolute top-1/2 -translate-y-1/2"></div>
                </div>
              </div>
            )}

            {/* Loading Spinner */}
            {isInitializing && (
              <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center gap-2 text-xs text-slate-300">
                <RefreshCw className="w-6 h-6 text-sky-400 animate-spin" />
                <span>Starting Camera...</span>
              </div>
            )}

            {/* Error Message in Viewfinder */}
            {cameraError && (
              <div className="absolute inset-0 bg-slate-950/95 p-6 flex flex-col items-center justify-center text-center space-y-3 z-10">
                <AlertTriangle className="w-10 h-10 text-amber-400 shrink-0" />
                <h4 className="font-bold text-sm text-white">Camera Access Notice</h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {cameraError}
                </p>
                <button
                  onClick={initScanner}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry Camera
                </button>
              </div>
            )}
          </div>

          <p className="text-xs text-slate-400 text-center max-w-xs leading-relaxed">
            Position the 2.5" x 2" QR Code printed on the product retail box inside the frame.
          </p>

          {/* Scanner Controls Bar */}
          <div className="flex items-center gap-2 pt-1 w-full justify-center">
            {cameras.length > 1 && (
              <button
                type="button"
                onClick={handleSwitchCamera}
                disabled={!isScanning}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700 disabled:opacity-50 transition-colors"
                title="Switch Camera (Front/Rear)"
              >
                <SwitchCamera className="w-4 h-4 text-sky-400" />
                <span>Switch Camera</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleScanning}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                isScanning
                  ? 'bg-rose-500/10 text-rose-300 border-rose-500/30 hover:bg-rose-500/20'
                  : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
              }`}
            >
              {isScanning ? (
                <>
                  <StopCircle className="w-4 h-4 text-rose-400" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 text-emerald-400" />
                  <span>Resume Scan</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Footer Fallback */}
        <div className="p-4 bg-slate-950/60 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
          <span>Camera not working?</span>
          <button
            type="button"
            onClick={onClose}
            className="text-sky-400 hover:text-sky-300 font-semibold"
          >
            Enter Serial Number Manually →
          </button>
        </div>
      </div>
    </div>
  );
}
