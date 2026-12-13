import React, { useMemo, useState } from 'react';
import { Lot } from '../../types';
import { Download, Printer } from 'lucide-react';
import { generateCode128Svg } from '../../utils/code128Barcode';
import { GSVISION_LABEL_LOGO_SVG, printLotBoxSticker } from '../../utils/printSticker';

interface LotStickerPrintProps {
  lot: Lot;
  onClose?: () => void;
}

export const LotStickerPrint: React.FC<LotStickerPrintProps> = ({ lot }) => {
  const [title, setTitle] = useState(lot.productName || '');
  const [modelNumber, setModelNumber] = useState(lot.productModel || '');
  const [lens, setLens] = useState('3.6mm');
  const [lightDistance, setLightDistance] = useState('White Light Distance : 20mtr');
  const [powerRating, setPowerRating] = useState('12V 160mA,2W MAX');
  const [serialNumber, setSerialNumber] = useState(lot.lotNumber || '');

  const barcodeSvg = useMemo(
    () => generateCode128Svg(serialNumber || lot.lotNumber || 'GSVISION', { height: 38, barWidth: 1.4, quietZone: 2 }).svg,
    [serialNumber, lot.lotNumber]
  );

  const handlePrint = () => {
    void printLotBoxSticker(lot, {
      title,
      modelNumber,
      lens,
      lightDistance,
      powerRating,
      serialNumber,
    });
  };

  const handleDownloadPng = () => {
    if (!lot.qrCodeDataUrl) return;
    const a = document.createElement('a');
    a.href = lot.qrCodeDataUrl;
    a.download = `${lot.lotNumber}-QR.png`;
    a.click();
  };

  return (
    <div className="space-y-4">
      {/* Action Toolbar */}
      <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
        <div>
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Product Box Label ({lot.lotNumber})
          </span>
          <p className="text-xs text-slate-500">{lot.quantity} units • {lot.dealerName}</p>
        </div>
        <div className="flex items-center gap-2">
          {lot.qrCodeDataUrl && (
            <button
              onClick={handleDownloadPng}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-100 flex items-center gap-1.5 shadow-sm"
            >
              <Download className="w-3.5 h-3.5" /> Download QR
            </button>
          )}
          <button
            onClick={handlePrint}
            className="px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-1.5 shadow-sm"
          >
            <Printer className="w-3.5 h-3.5" /> Print Box Label
          </button>
        </div>
      </div>

      {/* Quick Spec Overrides */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Product Title"
          className="col-span-2 px-2.5 py-1.5 border border-slate-300 rounded-lg"
        />
        <input
          type="text"
          value={modelNumber}
          onChange={(e) => setModelNumber(e.target.value)}
          placeholder="Model Number"
          className="px-2.5 py-1.5 font-mono border border-slate-300 rounded-lg"
        />
        <input
          type="text"
          value={lens}
          onChange={(e) => setLens(e.target.value)}
          placeholder="Lens (e.g. 3.6mm)"
          className="px-2.5 py-1.5 border border-slate-300 rounded-lg"
        />
        <input
          type="text"
          value={lightDistance}
          onChange={(e) => setLightDistance(e.target.value)}
          placeholder="White Light Distance : 20mtr"
          className="px-2.5 py-1.5 border border-slate-300 rounded-lg"
        />
        <input
          type="text"
          value={powerRating}
          onChange={(e) => setPowerRating(e.target.value)}
          placeholder="12V 160mA,2W MAX"
          className="px-2.5 py-1.5 border border-slate-300 rounded-lg"
        />
        <input
          type="text"
          value={serialNumber}
          onChange={(e) => setSerialNumber(e.target.value)}
          placeholder="Serial Number (SN)"
          className="col-span-2 px-2.5 py-1.5 font-mono border border-slate-300 rounded-lg"
        />
      </div>

      {/* Printable Box Label Preview */}
      <div className="flex justify-center p-4 bg-slate-100/60 rounded-xl border border-dashed border-slate-300">
        <div
          id="printable-lot-sticker"
          className="bg-white rounded-xl border border-slate-300 shadow-sm p-4 w-full max-w-[340px] text-black font-sans"
        >
          <div className="mb-1 pl-1" dangerouslySetInnerHTML={{ __html: GSVISION_LABEL_LOGO_SVG }} />

          <div className="text-[15px] font-extrabold leading-tight text-black">
            {title}
          </div>

          <div className="flex items-baseline gap-4 text-[15px] font-extrabold leading-tight mt-0.5 text-black">
            <span>Model: {modelNumber}</span>
            {lens && <span>{lens}</span>}
          </div>

          {lightDistance && (
            <div className="text-[14px] font-extrabold leading-tight mt-0.5 text-black">
              {lightDistance}
            </div>
          )}

          {powerRating && (
            <div className="text-[14px] font-extrabold leading-tight mt-0.5 text-black">
              {powerRating}
            </div>
          )}

          <div className="mt-2 mb-0.5 w-full" dangerouslySetInnerHTML={{ __html: barcodeSvg }} />

          <div className="text-[10.5px] font-bold tracking-wide text-black mb-2">
            SN:{serialNumber}
          </div>

          <div className="text-[11px] font-extrabold leading-snug text-black">
            Marketed By: GSVISION.
          </div>
          <div className="text-[11px] font-extrabold leading-snug text-black">
            Address : Ahilya Nagar, Sangamner,422605
          </div>
          <div className="text-[11px] font-extrabold leading-snug text-black">
            Maharashtra, INDIA
          </div>
        </div>
      </div>
    </div>
  );
};
