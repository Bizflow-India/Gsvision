import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { publicApi } from '../../services/api';
import { PublicLotQr } from '../../types';
import { StatusBadge } from '../../components/common/Badge';

const QrScannerModal = lazy(() =>
  import('../../components/common/QrScannerModal').then((m) => ({ default: m.QrScannerModal }))
);
import {
  ShieldCheck,
  AlertTriangle,
  Clock,
  Boxes,
  Camera,
  Phone,
  Mail,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight
} from 'lucide-react';

export const PublicScanPage: React.FC = () => {
  const { qrToken } = useParams<{ qrToken: string }>();
  const [lot, setLot] = useState<PublicLotQr | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!qrToken || qrToken === 'demo') {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    publicApi
      .getPublicLot(qrToken)
      .then((res) => {
        if (res.data.success) {
          setLot(res.data.data);
        } else {
          setError(res.data.message || 'Invalid or unregistered lot QR code');
        }
      })
      .catch((err) => {
        setError(
          err?.response?.data?.message ||
            'Lot QR code not found. Please verify the code or scan again.'
        );
      })
      .finally(() => {
        setLoading(false);
      });
  }, [qrToken]);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8 relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-72 bg-blue-600/15 blur-3xl pointer-events-none rounded-full" />

      {/* Top Header */}
      <header className="max-w-2xl mx-auto w-full flex items-center justify-between pb-6 border-b border-slate-800 relative z-10">
        <div className="flex items-center gap-3">
          <img
            src="/logo-icon-white.png"
            alt="GS Vision"
            className="w-10 h-10 object-contain drop-shadow-[0_0_12px_rgba(0,160,227,0.35)]"
          />
          <div>
            <h1 className="font-extrabold text-base tracking-tight text-white leading-tight flex items-center gap-1">
              GS <span className="text-cyan-400">VISION</span>
            </h1>
            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">
              Official CCTV Warranty Verification
            </span>
          </div>
        </div>

        <button
          onClick={() => setIsScannerOpen(true)}
          className="px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
        >
          <Camera className="w-3.5 h-3.5" /> Scan Another QR
        </button>
      </header>

      {/* Main Content Card */}
      <main className="max-w-xl mx-auto w-full my-auto py-8 relative z-10">
        {loading ? (
          <div className="bg-slate-800/80 backdrop-blur-md rounded-3xl border border-slate-700/80 p-12 text-center shadow-2xl">
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <h3 className="text-base font-bold text-white">Verifying Lot QR Code...</h3>
            <p className="text-xs text-slate-400 mt-1">Querying GS Vision Firestore Ledger</p>
          </div>
        ) : error ? (
          <div className="bg-slate-800/80 backdrop-blur-md rounded-3xl border border-rose-500/30 p-8 text-center shadow-2xl space-y-4">
            <div className="w-14 h-14 bg-rose-500/20 text-rose-400 rounded-2xl flex items-center justify-center mx-auto border border-rose-500/30">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">QR Code Not Recognized</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">{error}</p>
            </div>
            <button
              onClick={() => setIsScannerOpen(true)}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-lg shadow-blue-600/30"
            >
              <Camera className="w-4 h-4" /> Scan Box Again
            </button>
          </div>
        ) : lot ? (
          <div className="bg-slate-800/90 backdrop-blur-md rounded-3xl border border-slate-700/80 overflow-hidden shadow-2xl">
            {lot.warrantyStatus === 'NOT_STARTED' || lot.status === 'UNALLOCATED' ? (
              /* UNALLOCATED / PRE-PRINTED STOCK STATE */
              <div>
                <div className="p-6 text-center border-b bg-cyan-950/40 border-cyan-500/30">
                  <div className="inline-flex items-center gap-1.5 mb-2">
                    <span className="px-3 py-1 bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" /> Genuine GS Vision Product Batch
                    </span>
                  </div>
                  <h2 className="text-2xl font-black text-white tracking-tight">
                    Authentic GS Vision Product Info
                  </h2>
                  <p className="text-xs text-cyan-200/80 mt-1 max-w-md mx-auto">
                    Genuine GS Vision CCTV product batch. Warranty is NOT active on this batch QR — it activates separately on the Lot QR issued when allocated to an authorized dealer.
                  </p>
                </div>

                <div className="p-6 space-y-4">
                  {/* QR & Batch Details */}
                  <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-700/60 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Common Batch QR ID
                      </span>
                      <p className="font-mono text-base font-black text-cyan-400">
                        {lot.qrId || lot.lotNumber || 'GS-QR-BATCH'}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Batch Verification
                      </span>
                      <p className="font-semibold text-xs text-emerald-400">GS Vision Certified</p>
                    </div>
                  </div>

                  {/* Product Details */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Product Name & Model
                    </span>
                    <p className="text-base font-black text-white">{lot.productName}</p>
                    <p className="text-xs font-mono text-slate-300">{lot.productModel}</p>
                  </div>

                  {/* Warranty Status Notice */}
                  <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-700/50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400 font-bold uppercase">Warranty Coverage:</span>
                      <span className="text-xs font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                        Not Started (Product Info Only)
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      This batch QR identifies the genuine product model only. Official warranty starts strictly from the dealer allocation date using the unique Lot QR generated for that specific dealer lot.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              /* ALLOCATED / ACTIVE WARRANTY STATE */
              <div>
                <div
                  className={`p-6 text-center border-b ${
                    lot.warrantyStatus === 'ACTIVE'
                      ? 'bg-emerald-950/40 border-emerald-500/30'
                      : lot.warrantyStatus === 'EXPIRING_SOON'
                      ? 'bg-amber-950/40 border-amber-500/30'
                      : 'bg-rose-950/40 border-rose-500/30'
                  }`}
                >
                  <div className="inline-flex items-center gap-1.5 mb-2">
                    <StatusBadge status={lot.warrantyStatus} className="text-xs px-3 py-1" />
                  </div>
                  <h2 className="text-2xl font-black text-white tracking-tight">
                    {lot.warrantyStatus === 'ACTIVE' && 'Official Warranty Active'}
                    {lot.warrantyStatus === 'EXPIRING_SOON' && 'Warranty Expiring Soon'}
                    {lot.warrantyStatus === 'EXPIRED' && 'Warranty Expired'}
                    {lot.warrantyStatus === 'VOID' && 'Warranty Voided'}
                  </h2>
                  <p className="text-xs text-slate-300 mt-1">
                    {lot.daysRemaining > 0
                      ? `${lot.daysRemaining} days of valid warranty coverage remaining`
                      : 'Product unit is past the manufacturer warranty period'}
                  </p>
                </div>

                {/* Lot Information Body */}
                <div className="p-6 space-y-4">
                  <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-700/60 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        {lot.qrId ? 'Physical QR ID / Lot' : 'Lot Identification'}
                      </span>
                      <p className="font-mono text-base font-black text-blue-400">
                        {lot.qrId ? `${lot.qrId} (${lot.lotNumber})` : lot.lotNumber}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Unit Count</span>
                      <p className="font-mono text-base font-black text-white">{lot.lotQuantity} Unit</p>
                    </div>
                  </div>

                  {/* Product Info */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Product Name & Model</span>
                    <p className="text-base font-black text-white">{lot.productName}</p>
                    <p className="text-xs font-mono text-slate-300">{lot.productModel}</p>
                  </div>

                  {/* Dealer */}
                  <div className="space-y-1 pt-2 border-t border-slate-700/60">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Authorized Dealer</span>
                    <p className="text-sm font-bold text-slate-200">{lot.dealerName}</p>
                  </div>

                  {/* Timeline Dates */}
                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-700/60">
                    <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-700/50">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Allocation / Start Date</span>
                      <span className="font-mono text-xs font-bold text-white">{lot.warrantyStartDate}</span>
                    </div>
                    <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-700/50">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Warranty Expiry</span>
                      <span className="font-mono text-xs font-bold text-rose-400">{lot.warrantyExpiryDate}</span>
                    </div>
                  </div>

                  {/* Term */}
                  <div className="p-3 rounded-xl bg-blue-950/30 border border-blue-500/20 text-xs flex items-center justify-between">
                    <span className="text-blue-300">Manufacturer Term:</span>
                    <span className="font-bold text-white">{lot.warrantyDurationYears} Year(s) Replacement Coverage</span>
                  </div>
                </div>
              </div>
            )}

            {/* Footer Support Info */}
            <div className="p-4 bg-slate-900/90 border-t border-slate-700/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-blue-400" />
                <span>Support: {lot.supportPhone}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-blue-400" />
                <span>{lot.supportEmail}</span>
              </div>
            </div>
          </div>
        ) : (
          /* Empty / Demo State */
          <div className="bg-slate-800/80 backdrop-blur-md rounded-3xl border border-slate-700/80 p-8 text-center shadow-2xl space-y-4">
            <div className="w-16 h-16 bg-blue-500/10 text-blue-400 rounded-2xl flex items-center justify-center mx-auto border border-blue-500/30">
              <Boxes className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">Scan a CCTV Lot QR Code</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Scan the standard 2.5" x 2" sticker located on the CCTV carton or bulk lot packaging.
              </p>
            </div>
            <button
              onClick={() => setIsScannerOpen(true)}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-lg shadow-blue-600/30"
            >
              <Camera className="w-4 h-4" /> Open Camera Scanner
            </button>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="max-w-2xl mx-auto w-full pt-6 border-t border-slate-800 text-center text-xs text-slate-500 relative z-10 flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>© 2026 GS Vision CCTV Enterprise. All rights reserved.</span>
        <button
          onClick={() => navigate('/login')}
          className="text-blue-400 hover:text-blue-300 font-semibold inline-flex items-center gap-1"
        >
          Staff / Partner Sign In <ArrowRight className="w-3 h-3" />
        </button>
      </footer>

      {/* Scanner Modal (lazy loaded only when opened) */}
      {isScannerOpen && (
        <Suspense fallback={null}>
          <QrScannerModal isOpen={isScannerOpen} onClose={() => setIsScannerOpen(false)} />
        </Suspense>
      )}
    </div>
  );
};
