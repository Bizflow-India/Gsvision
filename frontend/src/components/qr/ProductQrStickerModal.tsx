import React, { useState } from 'react';
import { ProductQrCode } from '../../types';
import { Download, Printer, X, QrCode, Copy } from 'lucide-react';
import { ProductQrBatchPrintModal } from './ProductQrBatchPrintModal';
import { UnifiedStickerCard } from './UnifiedStickerCard';
import { printProductBatchStickers } from '../../utils/printSticker';

interface ProductQrStickerModalProps {
  qrCode: ProductQrCode;
  onClose: () => void;
}

export const ProductQrStickerModal: React.FC<ProductQrStickerModalProps> = ({ qrCode, onClose }) => {
  const [showMultiPrint, setShowMultiPrint] = useState(false);
  const [multiPrintCount] = useState<number>(Math.min(qrCode.totalQuantity || 10, 50));

  const handlePrint = () => {
    void printProductBatchStickers([qrCode]);
  };

  const handleDownloadPng = () => {
    if (!qrCode.qrCodeDataUrl) return;
    const a = document.createElement('a');
    a.href = qrCode.qrCodeDataUrl;
    a.download = `${qrCode.qrId}-QR.png`;
    a.click();
  };

  if (showMultiPrint) {
    const multiQrArray = Array.from({ length: multiPrintCount }, () => qrCode);
    return (
      <ProductQrBatchPrintModal
        qrCodes={multiQrArray}
        batchTitle={`Batch Sticker Sheet (${multiPrintCount} copies of ${qrCode.qrId})`}
        onClose={() => setShowMultiPrint(false)}
      />
    );
  }

  const totalUnits = qrCode.totalQuantity || 1;
  const availableUnits = qrCode.availableQuantity !== undefined ? qrCode.availableQuantity : totalUnits;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm print:p-0 print:bg-white">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden print:border-none print:shadow-none print:max-w-none">
        {/* Header - Screen only */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 print:hidden">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-blue-600" />
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Product Batch QR Sticker (Common Batch QR)</h3>
              <p className="text-[11px] text-slate-500">Same QR sticker is affixed to all {totalUnits} physical units in this batch</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Toolbar - Screen only */}
        <div className="flex items-center justify-between bg-slate-50 px-4 py-3 border-b border-slate-200 print:hidden flex-wrap gap-2">
          <div className="text-xs text-slate-600">
            <span className="font-semibold text-slate-800">Batch Sticker (2.5" × 2")</span>
            <p className="text-[11px] text-slate-500">Batch: {qrCode.qrId} ({totalUnits} physical cameras)</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPng}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-100 flex items-center gap-1.5 shadow-sm"
              title="Download high-resolution QR PNG for commercial printing"
            >
              <Download className="w-3.5 h-3.5" /> Download PNG
            </button>
            <button
              onClick={() => setShowMultiPrint(true)}
              className="px-3 py-1.5 text-xs font-semibold bg-indigo-50 border border-indigo-300 text-indigo-700 rounded-lg hover:bg-indigo-100 flex items-center gap-1.5 shadow-sm"
              title="Print multi-sticker sheet for all physical cameras in this batch"
            >
              <Copy className="w-3.5 h-3.5" /> Print Sheet
            </button>
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-1.5 shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" /> Print 1 Sticker
            </button>
          </div>
        </div>

        {/* Printable Sticker (2.5" x 2") */}
        <div className="p-6 flex justify-center bg-slate-100/70 print:p-0 print:bg-transparent">
          <UnifiedStickerCard
            id="printable-product-sticker"
            identifierLabel="Batch QR ID"
            identifierValue={qrCode.qrId}
            productName={qrCode.productName}
            productModel={qrCode.productModel}
            qrCodeDataUrl={qrCode.qrCodeDataUrl}
            statusTone={qrCode.status === 'ALLOCATED' || qrCode.status === 'FULLY_ALLOCATED' ? 'blue' : 'emerald'}
          />
        </div>

        {/* Footer - Screen only */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between print:hidden">
          <div className="text-xs text-slate-500">
            Stock: <span className="font-bold text-slate-800">{availableUnits}</span> / {totalUnits} units available
          </div>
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
