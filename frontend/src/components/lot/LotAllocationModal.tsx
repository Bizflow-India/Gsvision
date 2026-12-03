import React, { useState, useRef, useEffect } from 'react';
import { Dealer, Lot, Product, ProductQrCode } from '../../types';
import { adminApi, qrInventoryApi } from '../../services/api';
import { QrCameraSession, startFocusedQrCamera } from '../../utils/qrCameraHelper';
import {
  Boxes,
  Camera,
  CheckCircle2,
  AlertCircle,
  X,
  Barcode,
  Keyboard,
  ArrowRight,
  ArrowLeft,
  Calendar,
  Shield,
  Layers,
  Sparkles,
  Plus,
  Minus,
  RotateCcw,
  Edit3
} from 'lucide-react';

interface LotAllocationModalProps {
  isOpen: boolean;
  dealers: Dealer[];
  products: Product[];
  onClose: () => void;
  onSuccess: (createdLot: Lot) => void;
}

// Audio feedback helper for scanner guns / cameras
const playFeedbackSound = (type: 'success' | 'error') => {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'success') {
      osc.frequency.setValueAtTime(880, ctx.currentTime); // A5
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } else {
      osc.frequency.setValueAtTime(220, ctx.currentTime); // A3
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    }
  } catch {
    // AudioContext may be blocked or unavailable; fail silently
  }
};

export const LotAllocationModal: React.FC<LotAllocationModalProps> = ({
  isOpen,
  dealers,
  products,
  onClose,
  onSuccess,
}) => {
  const [step, setStep] = useState<1 | 2>(1);

  // Step 1: Configuration Form
  const todayStr = new Date().toISOString().split('T')[0];
  const [dealerId, setDealerId] = useState('');
  const [productId, setProductId] = useState('');
  const [availableBatches, setAvailableBatches] = useState<ProductQrCode[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [loadingBatches, setLoadingBatches] = useState(false);

  const [expectedQuantity, setExpectedQuantity] = useState<number>(10);
  const [warrantyDurationYears, setWarrantyDurationYears] = useState<number>(1);
  const [allocationDate, setAllocationDate] = useState<string>(todayStr);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [step1Error, setStep1Error] = useState<string | null>(null);

  // Step 2: Scanning & Quantity Counter State
  const [scannedCount, setScannedCount] = useState<number>(0);
  const [activeBatch, setActiveBatch] = useState<ProductQrCode | null>(null);
  const [hardwareInput, setHardwareInput] = useState('');
  const [scanMessage, setScanMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [isVerifyingScan, setIsVerifyingScan] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraZoom, setCameraZoom] = useState<number>(1);
  const [isSubmittingLot, setIsSubmittingLot] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  // Manual Count Override Modal
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [manualCountInput, setManualCountInput] = useState<number>(10);
  const [manualReasonInput, setManualReasonInput] = useState('');

  const hardwareInputRef = useRef<HTMLInputElement>(null);
  const cameraSessionRef = useRef<QrCameraSession | null>(null);
  const scannedCountRef = useRef<number>(0);
  const isVerifyingScanRef = useRef<boolean>(false);
  const lastScanTimestampRef = useRef<number>(0);

  useEffect(() => {
    scannedCountRef.current = scannedCount;
  }, [scannedCount]);

  // Init form defaults
  useEffect(() => {
    if (dealers.length > 0 && !dealerId) {
      setDealerId(dealers[0].dealerId);
    }
    if (products.length > 0 && !productId) {
      setProductId(products[0].productId);
      if (products[0].defaultWarrantyYears) {
        setWarrantyDurationYears(products[0].defaultWarrantyYears);
      }
    }
  }, [dealers, products]);

  // Load available batches whenever modal opens or productId changes
  useEffect(() => {
    if (isOpen && productId) {
      loadBatches(productId);
    }
  }, [isOpen, productId]);

  const getBatchAvailable = (b: ProductQrCode) =>
    b.availableQuantity !== undefined
      ? b.availableQuantity
      : Math.max(0, (b.totalQuantity || 0) - (b.allocatedQuantity || 0));

  const loadBatches = async (pId: string) => {
    setLoadingBatches(true);
    setAvailableBatches([]);
    try {
      const res = await qrInventoryApi.getAvailableBatches(pId);
      if (res.data.success && res.data.data) {
        // Filter out batches that are ALLOCATED / FULLY_ALLOCATED / VOID or have availableQuantity <= 0
        const activeOnly = res.data.data.filter((b) => {
          const avail = getBatchAvailable(b);
          return avail > 0 && b.status !== 'ALLOCATED' && b.status !== 'FULLY_ALLOCATED' && b.status !== 'VOID';
        });

        // Sort descending by availableQuantity so largest batches come first
        activeOnly.sort((a, b) => getBatchAvailable(b) - getBatchAvailable(a));

        setAvailableBatches(activeOnly);
        if (activeOnly.length > 0) {
          const best = activeOnly[0];
          const bestAvail = getBatchAvailable(best);
          setSelectedBatchId(best.qrId);
          setActiveBatch(best);
          setExpectedQuantity((prev) => (prev > 0 ? Math.min(prev, bestAvail) : Math.min(10, bestAvail)));
        } else {
          setSelectedBatchId('');
          setActiveBatch(null);
        }
      }
    } catch (err) {
      console.warn('Failed to fetch available batches', err);
      setAvailableBatches([]);
      setSelectedBatchId('');
      setActiveBatch(null);
    } finally {
      setLoadingBatches(false);
    }
  };

  // Auto-start camera by default when entering Step 2; stop camera when leaving Step 2
  useEffect(() => {
    if (!isOpen) return;
    if (step === 2) {
      startCamera();
    } else {
      stopCamera();
    }
  }, [isOpen, step]);

  // Keep hardware scanner input focused when in Step 2 (if camera is turned off)
  useEffect(() => {
    if (step === 2 && !isCameraActive && !isManualModalOpen) {
      const timer = setTimeout(() => {
        hardwareInputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [step, isCameraActive, isManualModalOpen, scannedCount]);

  // Cleanup camera on unmount or close
  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      resetState();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const resetState = () => {
    setStep(1);
    setScannedCount(0);
    scannedCountRef.current = 0;
    isVerifyingScanRef.current = false;
    lastScanTimestampRef.current = 0;
    setHardwareInput('');
    setScanMessage(null);
    setStep1Error(null);
    setSubmissionError(null);
    setIsManualModalOpen(false);
    stopCamera();
  };

  const selectedDealer = dealers.find((d) => d.dealerId === dealerId);
  const selectedProduct = products.find((p) => p.productId === productId);
  const selectedBatch = availableBatches.find((b) => b.qrId === selectedBatchId) || activeBatch;
  const selectedBatchAvailable = selectedBatch ? getBatchAvailable(selectedBatch) : 0;
  const isOutOfStock = !loadingBatches && selectedBatchAvailable <= 0;
  const exceedsAvailable = !loadingBatches && selectedBatchAvailable > 0 && expectedQuantity > selectedBatchAvailable;

  // Expiry date preview
  const calculatePreviewExpiry = (startDate: string, years: number) => {
    if (!startDate) return '—';
    try {
      const d = new Date(startDate);
      d.setFullYear(d.getFullYear() + years);
      d.setDate(d.getDate() - 1);
      return d.toISOString().split('T')[0];
    } catch {
      return '—';
    }
  };

  const handleStep1Proceed = (e: React.FormEvent) => {
    e.preventDefault();
    setStep1Error(null);

    if (!dealerId) {
      setStep1Error('Please select a dealer.');
      return;
    }
    if (!productId) {
      setStep1Error('Please select a product.');
      return;
    }
    if (!expectedQuantity || expectedQuantity < 1) {
      setStep1Error('Expected quantity must be at least 1 unit.');
      return;
    }
    if (loadingBatches) {
      setStep1Error('Checking available QR quantity. Please wait a moment.');
      return;
    }
    if (selectedBatchAvailable <= 0) {
      setStep1Error(`No QR quantity available for ${selectedProduct?.modelNumber || 'this product'}. Please generate a Batch QR first.`);
      return;
    }
    if (expectedQuantity > selectedBatchAvailable) {
      setStep1Error(`No quantity available! You entered ${expectedQuantity} units, but only ${selectedBatchAvailable} QR units are available.`);
      return;
    }
    if (!allocationDate) {
      setStep1Error('Please enter a valid allocation date.');
      return;
    }

    setScannedCount(0);
    scannedCountRef.current = 0;
    setStep(2);
  };

  // Validate and count a scanned QR code
  const processScannedCode = async (rawCode: string) => {
    const code = rawCode.trim();
    if (!code) return;

    // Concurrency lock
    if (isVerifyingScanRef.current) return;

    // Cooldown check for hardware scanner guns to prevent rapid duplicate keystroke bounce (< 350ms)
    const now = Date.now();
    if (now - lastScanTimestampRef.current < 350) {
      return;
    }
    lastScanTimestampRef.current = now;

    // Check if target count already reached
    if (scannedCountRef.current >= expectedQuantity) {
      playFeedbackSound('error');
      setScanMessage({
        text: `Target quantity of ${expectedQuantity} units already reached! Click Confirm Allocation to finalize.`,
        type: 'error',
      });
      return;
    }

    // Extract token/id if it's a URL
    let cleanCode = code;
    if (cleanCode.includes('/scan/')) {
      cleanCode = cleanCode.split('/scan/').pop()?.split('?')[0] || cleanCode;
    }

    // Validate with backend
    isVerifyingScanRef.current = true;
    setIsVerifyingScan(true);
    setScanMessage(null);

    try {
      const res = await qrInventoryApi.validateScan({
        qrToken: cleanCode,
        scannedCode: cleanCode,
        expectedProductId: productId,
        expectedBatchQrId: selectedBatchId || undefined,
      });

      if (res.data.success && res.data.data) {
        const result = res.data.data;
        const validatedBatch = result.qrCode || (result as any).qr;
        if (result.valid && validatedBatch) {
          // Update active batch if not set
          if (!activeBatch) {
            setActiveBatch(validatedBatch);
          }

          // Increment count
          const nextCount = scannedCountRef.current + 1;
          scannedCountRef.current = nextCount;
          setScannedCount(nextCount);
          playFeedbackSound('success');

          const remaining = expectedQuantity - nextCount;
          setScanMessage({
            text: nextCount >= expectedQuantity
              ? `All ${expectedQuantity} units verified! Click Confirm Allocation to activate warranty.`
              : `Scanned unit ${nextCount} of ${expectedQuantity}: [${validatedBatch.qrId}] ${validatedBatch.productModel} (${remaining} remaining)`,
            type: 'success',
          });

          // Auto-stop camera if target quantity reached
          if (nextCount >= expectedQuantity) {
            stopCamera();
          }
        } else {
          playFeedbackSound('error');
          setScanMessage({
            text: result.error || 'Invalid QR code. Please check that this QR belongs to the selected product batch.',
            type: 'error',
          });
        }
      } else {
        playFeedbackSound('error');
        setScanMessage({
          text: res.data.message || 'QR validation failed.',
          type: 'error',
        });
      }
    } catch (err: any) {
      playFeedbackSound('error');
      const serverMsg = err.response?.data?.message;
      setScanMessage({
        text: serverMsg || 'Error validating QR code with server.',
        type: 'error',
      });
    } finally {
      isVerifyingScanRef.current = false;
      setIsVerifyingScan(false);
      setHardwareInput('');
      if (!isCameraActive && !isManualModalOpen) {
        hardwareInputRef.current?.focus();
      }
    }
  };

  const handleHardwareInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (hardwareInput.trim()) {
        processScannedCode(hardwareInput);
      }
    }
  };

  // Adjustments: +1 scan
  const handleIncrementScan = () => {
    if (scannedCount >= expectedQuantity) return;
    const next = scannedCount + 1;
    setScannedCount(next);
    scannedCountRef.current = next;
    playFeedbackSound('success');
    if (next >= expectedQuantity) {
      stopCamera();
    }
  };

  // Adjustments: -1 undo
  const handleDecrementScan = () => {
    if (scannedCount <= 0) return;
    const next = scannedCount - 1;
    setScannedCount(next);
    scannedCountRef.current = next;
    setScanMessage({
      text: `Undid last scan. Current count: ${next} of ${expectedQuantity} units.`,
      type: 'success',
    });
  };

  // Manual Count Override Apply
  const handleApplyManualCount = () => {
    const count = Math.min(Math.max(0, manualCountInput), expectedQuantity);
    setScannedCount(count);
    scannedCountRef.current = count;
    setIsManualModalOpen(false);
    playFeedbackSound('success');
    setScanMessage({
      text: `Manually set count to ${count} of ${expectedQuantity} units.${manualReasonInput ? ` Note: "${manualReasonInput}"` : ''}`,
      type: 'success',
    });
    if (count >= expectedQuantity) {
      stopCamera();
    }
  };

  // Camera Scanner Support (QR-focused)
  const startCamera = async () => {
    setScanMessage(null);
    try {
      await stopCamera();

      setIsCameraActive(true);
      await new Promise((r) => setTimeout(r, 150));

      const viewport = document.getElementById('allocation-camera-viewport');
      if (!viewport) {
        throw new Error('Camera display area not found. Please click Use Camera again.');
      }

      const started = await startFocusedQrCamera({
        elementId: 'allocation-camera-viewport',
        initialZoom: cameraZoom,
        onDecode: (decodedText) => {
          processScannedCode(decodedText);
        },
      });
      if (!document.getElementById('allocation-camera-viewport')) {
        await started.session.stop();
        return;
      }
      cameraSessionRef.current = started.session;
    } catch (err: any) {
      console.warn('Failed to start camera:', err);
      setIsCameraActive(false);
      setScanMessage({
        text: err?.message?.includes('Permission') || err?.name === 'NotAllowedError'
          ? 'Camera access blocked by browser. Please allow camera permissions in the address bar lock icon.'
          : err?.message || 'Unable to start camera. Please check camera permissions or use USB scanner / manual entry.',
        type: 'error',
      });
    }
  };

  const stopCamera = async () => {
    if (cameraSessionRef.current) {
      const session = cameraSessionRef.current;
      cameraSessionRef.current = null;
      await session.stop();
    }
    setIsCameraActive(false);
  };

  const handleCameraZoomChange = async (newZoom: number) => {
    setCameraZoom(newZoom);
    if (cameraSessionRef.current) {
      await cameraSessionRef.current.setZoom(newZoom);
    }
  };

  // Step 3: Final Confirmation
  const handleConfirmAllocation = async () => {
    if (scannedCount !== expectedQuantity) {
      setSubmissionError(`Expected ${expectedQuantity} units, but only ${scannedCount} units have been verified.`);
      return;
    }

    setIsSubmittingLot(true);
    setSubmissionError(null);

    try {
      const payload = {
        dealerId,
        productId,
        quantity: expectedQuantity,
        warrantyDurationYears,
        allocationDate,
        batchQrId: selectedBatch?.qrId || selectedBatchId,
        batchQrToken: selectedBatch?.qrToken,
        scannedCount,
        manualAdjustmentReason: manualReasonInput.trim() || undefined,
        invoiceNumber: invoiceNumber.trim() || undefined,
        notes: notes.trim() || undefined,
      };

      const res = await adminApi.allocateLot(payload);
      if (res.data.success && res.data.data) {
        onSuccess(res.data.data);
        onClose();
      } else {
        setSubmissionError(res.data.message || 'Failed to allocate lot.');
      }
    } catch (err: any) {
      setSubmissionError(
        err.response?.data?.message || err.message || 'Failed to allocate lot. Please check network/server.'
      );
    } finally {
      setIsSubmittingLot(false);
    }
  };

  if (!isOpen) return null;

  const isComplete = scannedCount === expectedQuantity;
  const progressPercent = Math.min(100, Math.round((scannedCount / expectedQuantity) * 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full my-8 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                {step === 1 ? 'New Lot Allocation — Step 1: Configuration' : 'New Lot Allocation — Step 2: Scan Physical Products'}
              </h3>
              <p className="text-xs text-slate-500">
                {step === 1
                  ? 'Select dealer, product batch, quantity, and allocation date'
                  : 'Scan the common batch QR sticker on each physical unit to verify count & activate warranty'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* STEP 1: FORM CONFIGURATION */}
          {step === 1 && (
            <form onSubmit={handleStep1Proceed} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Dealer */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Select Dealer <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={dealerId}
                    onChange={(e) => setDealerId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="" disabled>Choose Dealer</option>
                    {dealers.map((d) => (
                      <option key={d.dealerId} value={d.dealerId}>
                        {d.companyName} ({d.name}) — {d.city || 'Active'}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Product */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Select CCTV Product <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={productId}
                    onChange={(e) => {
                      setProductId(e.target.value);
                      const prod = products.find((p) => p.productId === e.target.value);
                      if (prod?.defaultWarrantyYears) {
                        setWarrantyDurationYears(prod.defaultWarrantyYears);
                      }
                    }}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="" disabled>Choose Product</option>
                    {products.map((p) => (
                      <option key={p.productId} value={p.productId}>
                        {p.modelNumber} — {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Expected Quantity */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Allocation Quantity (Physical Units) <span className="text-rose-500">*</span>
                    </label>
                    {loadingBatches ? (
                      <span className="text-[10px] font-bold text-slate-400">Checking stock...</span>
                    ) : selectedBatchAvailable > 0 ? (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        Available: {selectedBatchAvailable} Units
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                        0 Available
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    min="1"
                    value={expectedQuantity || ''}
                    onChange={(e) => {
                      setStep1Error(null);
                      setExpectedQuantity(parseInt(e.target.value, 10) || 0);
                    }}
                    className={`w-full px-3 py-2 text-xs border rounded-xl focus:outline-none focus:ring-2 font-mono font-bold ${
                      isOutOfStock || exceedsAvailable
                        ? 'border-rose-500 bg-rose-50/40 text-rose-700 focus:ring-rose-500'
                        : 'border-slate-200 focus:ring-blue-500'
                    }`}
                    placeholder="e.g. 10, 50, 100"
                    required
                  />
                  {isOutOfStock ? (
                    <p className="text-[11px] font-bold text-rose-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      No quantity available! No QR stickers generated for {selectedProduct?.modelNumber || 'this product'}.
                    </p>
                  ) : exceedsAvailable ? (
                    <p className="text-[11px] font-bold text-rose-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      No quantity available! Only {selectedBatchAvailable} QR units available (entered {expectedQuantity}).
                    </p>
                  ) : (
                    <p className="text-[10px] text-slate-500 mt-1">
                      Total physical units of {selectedProduct?.modelNumber || 'product'} to allocate to this dealer.
                    </p>
                  )}
                </div>

                {/* Warranty Duration */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Warranty Duration <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[1, 2, 3].map((years) => (
                      <button
                        key={years}
                        type="button"
                        onClick={() => setWarrantyDurationYears(years)}
                        className={`py-2 text-xs font-bold rounded-xl border text-center transition-colors ${
                          warrantyDurationYears === years
                            ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {years} Year{years > 1 ? 's' : ''}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Allocation Date */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center justify-between">
                    <span>Allocation Date (Warranty Start) <span className="text-rose-500">*</span></span>
                  </label>
                  <input
                    type="date"
                    value={allocationDate}
                    onChange={(e) => setAllocationDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                    required
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    Warranty starts on this date. Expiry: <strong>{calculatePreviewExpiry(allocationDate, warrantyDurationYears)}</strong>
                  </p>
                </div>

                {/* Invoice Number */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Tax Invoice / DC Number (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. INV-2026-904"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Dispatch & Lot Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Dispatched via Express Cargo. Batch #4."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {step1Error && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {step1Error}
                </div>
              )}

              {/* Proceed Button */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loadingBatches || isOutOfStock || exceedsAvailable || expectedQuantity < 1}
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Proceed to Scanning <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: SCANNING INTERFACE */}
          {step === 2 && (
            <div className="space-y-4">
              {/* Context Summary Banner */}
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Dealer</span>
                  <p className="font-bold text-slate-900">{selectedDealer?.companyName || dealerId}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Product Model</span>
                  <p className="font-mono font-bold text-slate-900">{selectedProduct?.modelNumber || productId}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Batch QR ID</span>
                  <p className="font-mono font-bold text-blue-700">{selectedBatch?.qrId || selectedBatchId}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Allocation Date</span>
                  <p className="font-mono font-bold text-slate-900">{allocationDate}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Warranty Term</span>
                  <p className="font-bold text-blue-700">{warrantyDurationYears} Year{warrantyDurationYears > 1 ? 's' : ''}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg"
                >
                  Edit Config
                </button>
              </div>

              {/* Progress & Live Counter */}
              <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Scanning Progress
                    </span>
                    {isComplete ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Target Complete!
                      </span>
                    ) : (
                      <span className="text-xs text-slate-500">
                        {expectedQuantity - scannedCount} remaining to scan
                      </span>
                    )}
                  </div>
                  <div className="font-mono text-sm font-black text-slate-900 flex items-center gap-2">
                    <span className={isComplete ? 'text-emerald-600 text-xl' : 'text-blue-600 text-xl'}>
                      {scannedCount}
                    </span>{' '}
                    / {expectedQuantity} Units
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-slate-100 h-3.5 rounded-full overflow-hidden border border-slate-200">
                  <div
                    className={`h-full transition-all duration-300 rounded-full ${
                      isComplete ? 'bg-emerald-500' : 'bg-gradient-to-r from-blue-600 to-indigo-600'
                    }`}
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>

                {/* Quick Count Adjustments Toolbar */}
                <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
                  <span className="text-[11px] text-slate-500">
                    Each valid scan of Batch QR <strong className="font-mono text-blue-700">[{selectedBatch?.qrId || selectedBatchId}]</strong> increments the count by 1.
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        setScannedCount(expectedQuantity);
                        scannedCountRef.current = expectedQuantity;
                        playFeedbackSound('success');
                        stopCamera();
                        setScanMessage({
                          text: `All ${expectedQuantity} units verified! Click Confirm Allocation to finalize.`,
                          type: 'success',
                        });
                      }}
                      className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-sm cursor-pointer"
                      title="Directly verify all expected units at once"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Direct Verify All ({expectedQuantity} Units)
                    </button>
                    <button
                      type="button"
                      onClick={handleIncrementScan}
                      disabled={scannedCount >= expectedQuantity}
                      className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-bold flex items-center gap-1 border border-blue-200 disabled:opacity-40 cursor-pointer"
                      title="Manual scan (+1)"
                    >
                      <Plus className="w-3 h-3" /> +1 Scan
                    </button>
                    <button
                      type="button"
                      onClick={handleDecrementScan}
                      disabled={scannedCount <= 0}
                      className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                      title="Undo last scan (-1)"
                    >
                      <Minus className="w-3 h-3" /> -1 Undo
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setManualCountInput(expectedQuantity);
                        setIsManualModalOpen(true);
                      }}
                      className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-bold border border-slate-300 flex items-center gap-1 cursor-pointer"
                      title="Directly enter count (e.g. for bulk pallet verification)"
                    >
                      <Edit3 className="w-3 h-3 text-slate-500" /> Set Count
                    </button>
                  </div>
                </div>
              </div>

              {/* Scanner Inputs */}
              {!isComplete && (
                <div className="bg-blue-50/60 border border-blue-200 p-4 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
                      <Barcode className="w-4 h-4 text-blue-600" />
                      <span>Scan Common Batch QR on Physical Products</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => (isCameraActive ? stopCamera() : startCamera())}
                      className="px-2.5 py-1 text-xs font-bold text-blue-700 bg-white border border-blue-300 rounded-lg hover:bg-blue-50 flex items-center gap-1 shadow-sm"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      {isCameraActive ? 'Close Camera' : 'Use Camera'}
                    </button>
                  </div>

                  {/* Camera Viewport Container */}
                  <div className={`p-3 bg-white rounded-xl border border-blue-200 flex flex-col items-center gap-2 ${isCameraActive ? 'flex' : 'hidden'}`}>
                    <div className="relative w-[320px] h-[240px] rounded-xl overflow-hidden bg-slate-950">
                      <div id="allocation-camera-viewport" className="w-full h-full overflow-hidden" />
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <div className="w-[165px] h-[165px] border-2 border-cyan-400/90 rounded-lg" />
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <span className="font-bold text-slate-600">QR Focus Zoom:</span>
                      {[1, 1.5, 2].map((z) => (
                        <button
                          key={z}
                          type="button"
                          onClick={() => handleCameraZoomChange(z)}
                          className={`px-2 py-0.5 rounded font-bold border ${
                            cameraZoom === z
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          {z}x
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-500 text-center">
                      Hold QR sticker inside the center square (~20–30 cm from webcam)
                    </p>
                  </div>

                  {/* Hardware / Barcode Gun Text Input */}
                  <div className="relative">
                    <input
                      ref={hardwareInputRef}
                      type="text"
                      placeholder={`Scan Batch QR [${selectedBatch?.qrId || selectedBatchId}] on physical product...`}
                      value={hardwareInput}
                      onChange={(e) => setHardwareInput(e.target.value)}
                      onKeyDown={handleHardwareInputKeyDown}
                      disabled={isVerifyingScan || isComplete}
                      className="w-full pl-3 pr-20 py-2.5 text-xs font-mono border border-blue-300 rounded-xl bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => processScannedCode(hardwareInput)}
                      disabled={!hardwareInput.trim() || isVerifyingScan}
                      className="absolute right-1.5 top-1.5 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold disabled:opacity-50"
                    >
                      {isVerifyingScan ? 'Verifying...' : 'Count'}
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500 flex items-center gap-1">
                    <Keyboard className="w-3 h-3 text-slate-400" />
                    Each barcode gun scan auto-presses Enter and increments the unit counter by 1.
                  </p>
                </div>
              )}

              {/* Scan Feedback Message */}
              {scanMessage && (
                <div
                  className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                    scanMessage.type === 'success'
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border border-rose-200 text-rose-800'
                  }`}
                >
                  {scanMessage.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  )}
                  <span>{scanMessage.text}</span>
                </div>
              )}

              {submissionError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {submissionError}
                </div>
              )}

              {/* Step 2 Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Config
                </button>

                <button
                  type="button"
                  onClick={handleConfirmAllocation}
                  disabled={!isComplete || isSubmittingLot}
                  className={`px-5 py-2.5 text-xs font-bold text-white rounded-xl shadow-sm flex items-center gap-2 transition-all ${
                    isComplete
                      ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20'
                      : 'bg-slate-300 cursor-not-allowed text-slate-500'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {isSubmittingLot
                    ? 'Confirming Allocation...'
                    : isComplete
                    ? `Confirm Allocation of ${expectedQuantity} Units`
                    : `Scan ${expectedQuantity - scannedCount} more units to confirm`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Manual Count Override Modal */}
      {isManualModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Edit3 className="w-4 h-4 text-blue-600" /> Manual Quantity Correction
              </h4>
              <button
                type="button"
                onClick={() => setIsManualModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Verified Physical Count (Max: {expectedQuantity})
              </label>
              <input
                type="number"
                min="0"
                max={expectedQuantity}
                value={manualCountInput}
                onChange={(e) => setManualCountInput(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm font-bold font-mono border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Reason / Verification Note (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Carton sealed check / bulk dispatch"
                value={manualReasonInput}
                onChange={(e) => setManualReasonInput(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsManualModalOpen(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyManualCount}
                className="px-4 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl"
              >
                Set Count to {manualCountInput}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
