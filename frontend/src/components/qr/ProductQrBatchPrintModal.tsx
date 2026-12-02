import React from 'react';
import { ProductQrCode } from '../../types';
import { Printer, X } from 'lucide-react';
import { UnifiedStickerCard } from './UnifiedStickerCard';
import { printProductBatchStickers } from '../../utils/printSticker';

interface ProductQrBatchPrintModalProps {
  qrCodes: ProductQrCode[];
  batchTitle?: string;
  onClose: () => void;
}

export const ProductQrBatchPrintModal: React.FC<ProductQrBatchPrintModalProps> = ({
  qrCodes,
  batchTitle = 'Batch Product QR Stickers',
  onClose,
}) => {
  const handlePrint = () => {
    void printProductBatchStickers(qrCodes);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm print:p-0 print:bg-white print:fixed print:inset-0">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden print:border-none print:shadow-none print:max-w-none print:max-h-none print:h-auto">
        {/* Header - Screen only */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 print:hidden shrink-0">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">{batchTitle}</h3>
            <p className="text-xs text-slate-500">
              {qrCodes.length} physical stickers ready for standard A4 / label sheet printing
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-blue-500/20"
            >
              <Printer className="w-4 h-4" /> Print {qrCodes.length} Stickers
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Grid */}
        <div className="overflow-y-auto p-6 bg-slate-50 print:p-0 print:bg-white print:overflow-visible">
          <div id="printable-batch-sheet" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 print:grid-cols-2 print:gap-3 print:break-inside-avoid">
            {qrCodes.map((qr, index) => (
              <div key={`${qr.qrId}-${index}`} className="break-inside-avoid">
                <UnifiedStickerCard
                  identifierLabel="Batch QR ID"
                  identifierValue={qr.qrId}
                  productName={qr.productName}
                  productModel={qr.productModel}
                  qrCodeDataUrl={qr.qrCodeDataUrl}
                  statusTone={qr.status === 'ALLOCATED' || qr.status === 'FULLY_ALLOCATED' ? 'blue' : 'emerald'}
                  compact
                />
              </div>
            ))}
          </div>
        </div>

        {/* Footer - Screen only */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between print:hidden shrink-0">
          <span className="text-xs text-slate-500">Showing {qrCodes.length} stickers in print layout</span>
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-100"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
