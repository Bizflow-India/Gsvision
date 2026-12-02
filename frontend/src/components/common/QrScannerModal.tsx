import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Camera, X, ArrowRight, AlertCircle, Upload, Search, Image as ImageIcon, Video, VideoOff, ZoomIn } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { QrCameraSession, startFocusedQrCamera } from '../../utils/qrCameraHelper';

interface QrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QrScannerModal: React.FC<QrScannerModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'camera' | 'file' | 'manual'>('camera');
  const [manualToken, setManualToken] = useState('');
  const [scanError, setScanError] = useState<string | null>(null);
  const [isCameraRunning, setIsCameraRunning] = useState(false);
  const [startingCamera, setStartingCamera] = useState(false);
  const [scanningFile, setScanningFile] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [cameras, setCameras] = useState<Array<{ id: string; label: string }>>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const cameraSessionRef = useRef<QrCameraSession | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const navigate = useNavigate();

  const handleSuccess = (decodedText: string) => {
    void stopCamera();
    let token = decodedText.trim();
    if (token.includes('/scan/')) {
      token = token.split('/scan/').pop()?.split('?')[0] || token;
    }
    onClose();
    navigate(`/scan/${token}`);
  };

  const startCamera = async (overrideCameraId?: string) => {
    setScanError(null);
    setStartingCamera(true);
    try {
      await stopCamera();

      const started = await startFocusedQrCamera({
        elementId: 'qr-camera-viewport',
        preferredDeviceId: overrideCameraId || selectedCameraId || undefined,
        initialZoom: zoomLevel,
        onDecode: (decodedText) => {
          handleSuccess(decodedText);
        },
      });

      cameraSessionRef.current = started.session;
      setCameras(started.cameras);
      setSelectedCameraId(started.activeCameraId);
      setIsCameraRunning(true);
    } catch (err: any) {
      console.warn('Camera failed to start:', err);
      setIsCameraRunning(false);
      setScanError(
        err?.message || 'Unable to access camera. Please check device permissions or use "Upload Image" / "Enter Lot #" tabs.'
      );
    } finally {
      setStartingCamera(false);
    }
  };

  const stopCamera = async () => {
    if (cameraSessionRef.current) {
      const session = cameraSessionRef.current;
      cameraSessionRef.current = null;
      await session.stop();
    }
    setIsCameraRunning(false);
  };

  const handleZoomChange = async (newZoom: number) => {
    setZoomLevel(newZoom);
    if (cameraSessionRef.current) {
      await cameraSessionRef.current.setZoom(newZoom);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setScanError(null);
      return;
    }

    // Auto-attempt camera start when opened on camera tab
    if (activeTab === 'camera') {
      const timer = setTimeout(() => {
        startCamera();
      }, 250);
      return () => {
        clearTimeout(timer);
        stopCamera();
      };
    } else {
      stopCamera();
    }
  }, [isOpen, activeTab]);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setScanningFile(true);
    setScanError(null);

    try {
      const tempScanner = new Html5Qrcode('qr-hidden-file-engine', {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        useBarCodeDetectorIfSupported: true,
        verbose: false,
      });
      const decodedText = await tempScanner.scanFile(file, true);
      tempScanner.clear();
      handleSuccess(decodedText);
    } catch (err: any) {
      setScanError('Could not detect a valid QR code in the selected image. Please ensure the QR is clear and well-lit.');
    } finally {
      setScanningFile(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualToken.trim()) {
      handleSuccess(manualToken.trim());
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-blue-100 text-blue-600">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Scan Lot QR Code</h3>
              <p className="text-xs text-slate-500">Verify product lot carton sticker & warranty status</p>
            </div>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-slate-100/70 p-1 text-xs font-bold text-slate-600">
          <button
            type="button"
            onClick={() => setActiveTab('camera')}
            className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === 'camera'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Camera className="w-3.5 h-3.5" /> Live Camera
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('file')}
            className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === 'file'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Upload className="w-3.5 h-3.5" /> Upload Image
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('manual')}
            className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === 'manual'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Search className="w-3.5 h-3.5" /> Enter Lot #
          </button>
        </div>

        {/* Body Content */}
        <div className="p-4">
          {scanError && (
            <div className="mb-3 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{scanError}</span>
            </div>
          )}

          {/* TAB 1: Camera Scanner */}
          {activeTab === 'camera' && (
            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-xl bg-slate-950 text-white h-[300px] flex items-center justify-center border border-slate-300">
                <div id="qr-camera-viewport" className="w-full h-full overflow-hidden" />

                {/* Strict Center QR Focus Guide */}
                {isCameraRunning && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="w-[185px] h-[185px] border-2 border-cyan-400/90 rounded-xl relative">
                      <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap bg-slate-950/85 text-cyan-300 text-[10px] font-bold px-2 py-0.5 rounded">
                        QR Focus Area
                      </span>
                    </div>
                  </div>
                )}

                {!isCameraRunning && !startingCamera && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center bg-slate-900/90 text-slate-300 space-y-3">
                    <VideoOff className="w-10 h-10 text-slate-500" />
                    <div>
                      <p className="text-xs font-bold text-white">Camera is not active</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Click below to start your webcam or device camera</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => startCamera()}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md shadow-blue-600/20"
                    >
                      <Video className="w-4 h-4" /> Start Camera
                    </button>
                  </div>
                )}

                {startingCamera && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-4 bg-slate-900/90 text-white space-y-2">
                    <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-xs font-semibold">Starting QR-focused camera...</p>
                  </div>
                )}
              </div>

              {isCameraRunning && (
                <div className="space-y-2">
                  <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
                    <div className="flex items-center gap-1">
                      <ZoomIn className="w-3.5 h-3.5 text-blue-600" />
                      <span className="text-[11px] font-bold text-slate-600">Focus Zoom:</span>
                      {[1, 1.5, 2].map((z) => (
                        <button
                          key={z}
                          type="button"
                          onClick={() => handleZoomChange(z)}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                            zoomLevel === z
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          {z}x
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={stopCamera}
                      className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
                    >
                      Pause Camera
                    </button>
                  </div>

                  {cameras.length > 1 && (
                    <select
                      value={selectedCameraId}
                      onChange={(e) => {
                        setSelectedCameraId(e.target.value);
                        void startCamera(e.target.value);
                      }}
                      className="w-full px-2.5 py-1.5 text-[11px] border border-slate-200 rounded-lg bg-white text-slate-700"
                    >
                      {cameras.map((cam) => (
                        <option key={cam.id} value={cam.id}>
                          {cam.label}
                        </option>
                      ))}
                    </select>
                  )}

                  <p className="text-[11px] text-slate-500">
                    Hold QR sticker steady inside the center box (~20–30 cm from webcam).
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Upload Image File */}
          {activeTab === 'file' && (
            <div className="space-y-3">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="cursor-pointer border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50 hover:bg-blue-50/40 rounded-xl p-8 flex flex-col items-center justify-center text-center transition-colors min-h-[240px]"
              >
                <div className="p-3 bg-blue-100 text-blue-600 rounded-full mb-3">
                  <ImageIcon className="w-6 h-6" />
                </div>
                <h4 className="text-xs font-bold text-slate-800">
                  {scanningFile ? 'Analyzing QR Code...' : 'Click or Drag & Drop QR Image'}
                </h4>
                <p className="text-[11px] text-slate-500 mt-1 max-w-[220px]">
                  Upload a photo, screenshot, or downloaded sticker (PNG, JPG, WEBP)
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                {scanningFile && (
                  <div className="mt-3 flex items-center gap-2 text-xs text-blue-600 font-semibold">
                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                    Decoding QR image...
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: Enter Lot Number or QR Token Manually */}
          {activeTab === 'manual' && (
            <div className="space-y-3 py-2">
              <form onSubmit={handleManualSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Lot Number or QR Token
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. GS-LOT-202611-0001 or QR token"
                    value={manualToken}
                    onChange={(e) => setManualToken(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enter the human-readable lot number from carton box or invoice.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={!manualToken.trim()}
                  className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
                >
                  Verify Lot Details <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {/* Hidden element required for html5-qrcode file scanning engine */}
          <div id="qr-hidden-file-engine" className="hidden" />

          {/* Bottom Quick Switch Hint */}
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Tip: Works with phone cameras, image files & lot numbers</span>
            {activeTab !== 'manual' && (
              <button
                type="button"
                onClick={() => setActiveTab('manual')}
                className="text-blue-600 hover:underline font-semibold"
              >
                Enter Lot #
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
