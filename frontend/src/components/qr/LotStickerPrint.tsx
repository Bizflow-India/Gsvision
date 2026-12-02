import React from 'react';
import { Lot } from '../../types';
import { Download, Printer } from 'lucide-react';
import { UnifiedStickerCard } from './UnifiedStickerCard';
import { printLotBoxSticker } from '../../utils/printSticker';

interface LotStickerPrintProps {
  lot: Lot;
  onClose?: () => void;
}

export const LotStickerPrint: React.FC<LotStickerPrintProps> = ({ lot }) => {
  const handlePrint = () => {
    void printLotBoxSticker(lot);
  };

  const handleDownloadPng = () => {
    if (!lot.qrCodeDataUrl) return;
    const a = document.createElement('a');
    a.href = lot.qrCodeDataUrl;
    a.download = `${lot.lotNumber}-QR.png`;
    a.click();
  };

  const statusTone =
    lot.warrantyStatus === 'ACTIVE'
      ? 'emerald'
      : lot.warrantyStatus === 'EXPIRING_SOON'
      ? 'amber'
      : lot.warrantyStatus === 'EXPIRED' || lot.warrantyStatus === 'VOID'
      ? 'rose'
      : 'slate';

  return (
    <div className="space-y-4">
      {/* Action Toolbar */}
      <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
        <div>
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Standard Retail Box Sticker (2.5" × 2")
          </span>
          <p className="text-xs text-slate-500">One common QR code identifying all {lot.quantity} units</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadPng}
            className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-100 flex items-center gap-1.5 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" /> Download QR
          </button>
          <button
            onClick={handlePrint}
            className="px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-1.5 shadow-sm"
          >
            <Printer className="w-3.5 h-3.5" /> Print Box Sticker
          </button>
        </div>
      </div>

      {/* Printable Sticker Representation */}
      <div className="flex justify-center p-4 bg-slate-100/60 rounded-xl border border-dashed border-slate-300">
        <UnifiedStickerCard
          id="printable-lot-sticker"
          identifierLabel="Lot Number"
          identifierValue={lot.lotNumber}
          productName={lot.productName}
          productModel={lot.productModel}
          qrCodeDataUrl={lot.qrCodeDataUrl}
          statusLabel={lot.warrantyStatus || 'ACTIVE'}
          statusTone={statusTone}
        />
      </div>
    </div>
  );
};
