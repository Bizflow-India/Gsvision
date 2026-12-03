import React, { Suspense, lazy, useEffect, useState } from 'react';
import { adminApi } from '../../services/api';
import { Lot } from '../../types';
import { StatusBadge } from '../../components/common/Badge';
import { LotStickerPrint } from '../../components/qr/LotStickerPrint';
import { QrCode, Search, Download, Printer, Camera, Boxes, X } from 'lucide-react';

const QrScannerModal = lazy(() =>
  import('../../components/common/QrScannerModal').then((m) => ({ default: m.QrScannerModal }))
);

export const AdminQrManagementPage: React.FC = () => {
  const [lots, setLots] = useState<Lot[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedLot, setSelectedLot] = useState<Lot | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  useEffect(() => {
    fetchLots();
  }, []);

  const fetchLots = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getLots(search);
      if (res.data.success) {
        setLots(res.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load lots', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredLots = lots.filter((lot) => {
    if (!search.trim()) return true;
    const s = search.toLowerCase();
    return (
      lot.lotNumber.toLowerCase().includes(s) ||
      lot.productName.toLowerCase().includes(s) ||
      lot.dealerName.toLowerCase().includes(s) ||
      lot.qrToken.toLowerCase().includes(s)
    );
  });

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <QrCode className="w-6 h-6 text-blue-600" />
            Lot QR Code & Box Sticker Hub
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Generate, inspect, download, and print 2.5" × 2" common lot QR stickers for physical packaging
          </p>
        </div>
        <button
          onClick={() => setIsScannerOpen(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-blue-500/20"
        >
          <Camera className="w-4 h-4" /> Scan Camera QR
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by lot number, dealer, product, or QR token..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Grid of QR Stickers */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-full py-16 text-center text-xs text-slate-400">Loading QR codes...</div>
        ) : filteredLots.length > 0 ? (
          filteredLots.map((lot) => (
            <div
              key={lot.lotId}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-xs font-bold text-slate-900">{lot.lotNumber}</span>
                  <StatusBadge status={lot.warrantyStatus} className="text-[10px]" />
                </div>

                <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div className="p-1.5 bg-white border border-slate-200 rounded-lg shrink-0">
                    <img
                      src={lot.qrCodeDataUrl}
                      alt={`QR for ${lot.lotNumber}`}
                      className="w-20 h-20 object-contain"
                    />
                  </div>
                  <div className="overflow-hidden space-y-1">
                    <p className="font-bold text-xs text-slate-900 line-clamp-1">{lot.productName}</p>
                    <p className="text-[11px] text-slate-600 line-clamp-1">{lot.dealerName}</p>
                    <span className="font-mono font-bold text-blue-700 text-xs block">
                      {lot.quantity} Units in Lot
                    </span>
                  </div>
                </div>

                <div className="mt-3 text-[11px] text-slate-500 space-y-0.5">
                  <div>
                    Sale Date: <strong className="text-slate-700">{lot.saleDate}</strong>
                  </div>
                  <div>
                    Warranty Expiry: <strong className="text-rose-700 font-mono font-bold">{lot.warrantyExpiryDate}</strong>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => setSelectedLot(lot)}
                  className="flex-1 py-1.5 px-3 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" /> Print 2.5"×2" Sticker
                </button>
                <a
                  href={lot.qrCodeDataUrl}
                  download={`${lot.lotNumber}-QR.png`}
                  className="py-1.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold flex items-center justify-center gap-1"
                  title="Download PNG"
                >
                  <Download className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full py-16 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200">
            No lot QR codes found matching your search.
          </div>
        )}
      </div>

      {/* Lot Sticker Modal */}
      {selectedLot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative my-8">
            <button
              onClick={() => setSelectedLot(null)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-black text-slate-900 mb-1">Print Lot Box Sticker</h3>
            <p className="text-xs text-slate-500 mb-4">Official box sticker for Lot {selectedLot.lotNumber}</p>
            <LotStickerPrint lot={selectedLot} onClose={() => setSelectedLot(null)} />
          </div>
        </div>
      )}

      {/* Scanner Modal (lazy loaded only when opened) */}
      {isScannerOpen && (
        <Suspense fallback={null}>
          <QrScannerModal isOpen={isScannerOpen} onClose={() => setIsScannerOpen(false)} />
        </Suspense>
      )}
    </div>
  );
};
