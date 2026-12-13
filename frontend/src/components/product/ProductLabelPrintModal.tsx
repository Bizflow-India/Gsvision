import React, { useEffect, useMemo, useState } from 'react';
import { Printer, X, Tag } from 'lucide-react';
import { Product } from '../../types';
import { generateCode128Svg } from '../../utils/code128Barcode';
import {
  GSVISION_LABEL_LOGO_SVG,
  printProductLabels,
  ProductLabelPrintData,
} from '../../utils/printSticker';

interface ProductLabelPrintModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  justCreated?: boolean;
}

const buildDefaultSerial = (modelNumber: string): string => {
  const cleanModel = (modelNumber || 'GSMODEL').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  return `${cleanModel}${yy}${mm}S0001`;
};

const incrementSerial = (baseSerial: string, offset: number): string => {
  if (offset === 0) return baseSerial;
  const match = baseSerial.match(/^(.*?)(\d+)$/);
  if (!match) return `${baseSerial}-${offset + 1}`;
  const [, prefix, numStr] = match;
  const nextNum = parseInt(numStr, 10) + offset;
  return `${prefix}${String(nextNum).padStart(numStr.length, '0')}`;
};

export const ProductLabelPrintModal: React.FC<ProductLabelPrintModalProps> = ({
  product,
  isOpen,
  onClose,
  justCreated = false,
}) => {
  const [title, setTitle] = useState('');
  const [modelNumber, setModelNumber] = useState('');
  const [lens, setLens] = useState('');
  const [lightDistance, setLightDistance] = useState('');
  const [powerRating, setPowerRating] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [manufacturedBy, setManufacturedBy] = useState('GSVISION.');
  const [originText, setOriginText] = useState('Made in India');
  const [addressLine1, setAddressLine1] = useState('Ahilya Nagar, Sangamner,422605');
  const [addressLine2, setAddressLine2] = useState('Maharashtra, INDIA');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!product || !isOpen) return;
    const specs = product.specifications || {};
    const nightVision = specs.NightVision || '';
    const formattedLight = nightVision
      ? nightVision.toLowerCase().includes('distance')
        ? nightVision
        : `White Light Distance : ${nightVision}`
      : 'White Light Distance : 20mtr';

    setTitle(product.name || '');
    setModelNumber(product.modelNumber || '');
    setLens(specs.Lens || '3.6mm');
    setLightDistance(formattedLight);
    setPowerRating(specs.Power || '12V 160mA,2W MAX');
    setSerialNumber(buildDefaultSerial(product.modelNumber));
    setQuantity(1);
  }, [product, isOpen]);

  const barcodeSvg = useMemo(
    () => generateCode128Svg(serialNumber || 'GSVISION', { height: 42, barWidth: 1.5, quietZone: 2 }).svg,
    [serialNumber]
  );

  if (!isOpen || !product) return null;

  const handlePrint = () => {
    const count = Math.max(1, Math.min(500, quantity || 1));
    const items: ProductLabelPrintData[] = Array.from({ length: count }, (_, idx) => ({
      title,
      modelNumber,
      lens,
      lightDistance,
      powerRating,
      serialNumber: incrementSerial(serialNumber.trim() || buildDefaultSerial(modelNumber), idx),
      manufacturedBy,
      originText,
      addressLine1,
      addressLine2,
    }));
    printProductLabels(items);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full p-6 relative my-8">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-1">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Tag className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900">
              {justCreated ? 'Product Saved — Print Product Label' : 'Print Product Label'}
            </h3>
            <p className="text-xs text-slate-500">
              Review or customize product sticker details and serial barcode before printing
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-5">
          {/* Left: Editable Label Fields */}
          <div className="lg:col-span-6 space-y-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                Product Title Line
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Model Number
                </label>
                <input
                  type="text"
                  value={modelNumber}
                  onChange={(e) => setModelNumber(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Lens
                </label>
                <input
                  type="text"
                  value={lens}
                  onChange={(e) => setLens(e.target.value)}
                  placeholder="3.6mm"
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Light / IR Distance
                </label>
                <input
                  type="text"
                  value={lightDistance}
                  onChange={(e) => setLightDistance(e.target.value)}
                  placeholder="White Light Distance : 20mtr"
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Power Rating
                </label>
                <input
                  type="text"
                  value={powerRating}
                  onChange={(e) => setPowerRating(e.target.value)}
                  placeholder="12V 160mA,2W MAX"
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="col-span-2">
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Starting Serial Number (SN)
                </label>
                <input
                  type="text"
                  value={serialNumber}
                  onChange={(e) => setSerialNumber(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Label Qty
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Manufactured By
                </label>
                <input
                  type="text"
                  value={manufacturedBy}
                  onChange={(e) => setManufacturedBy(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Origin Label
                </label>
                <input
                  type="text"
                  value={originText}
                  onChange={(e) => setOriginText(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Address Line 1
                </label>
                <input
                  type="text"
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                  Address Line 2
                </label>
                <input
                  type="text"
                  value={addressLine2}
                  onChange={(e) => setAddressLine2(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Right: Live Label Preview */}
          <div className="lg:col-span-6 flex flex-col justify-between bg-slate-100 rounded-2xl p-5 border border-slate-200">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-3">
                Live Label Preview
              </span>

              <div className="bg-white rounded-xl border border-slate-300 shadow-sm p-4 max-w-[340px] mx-auto text-black font-sans">
                <div
                  className="mb-1 pl-1"
                  dangerouslySetInnerHTML={{ __html: GSVISION_LABEL_LOGO_SVG }}
                />

                <div className="text-[15px] font-extrabold leading-tight text-black">
                  {title || 'Product Title'}
                </div>

                <div className="flex items-baseline gap-4 text-[15px] font-extrabold leading-tight mt-0.5 text-black">
                  <span>Model: {modelNumber || 'MODEL'}</span>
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

                <div
                  className="mt-2 mb-0.5 w-full"
                  dangerouslySetInnerHTML={{ __html: barcodeSvg }}
                />

                <div className="text-[10.5px] font-bold tracking-wide text-black mb-2">
                  SN:{serialNumber}
                </div>

                <div className="flex justify-between items-baseline text-[11px] font-extrabold leading-snug text-black">
                  <span>Manufactured By: {manufacturedBy}</span>
                  <span>{originText}</span>
                </div>
                <div className="text-[11px] font-extrabold leading-snug text-black">
                  Address : {addressLine1}
                </div>
                <div className="text-[11px] font-extrabold leading-snug text-black">
                  {addressLine2}
                </div>
              </div>
            </div>

            {quantity > 1 && (
              <p className="text-[11px] text-slate-600 text-center mt-3">
                Will print <strong>{quantity}</strong> sequential labels (from{' '}
                <code className="font-mono">{serialNumber}</code> to{' '}
                <code className="font-mono">{incrementSerial(serialNumber, quantity - 1)}</code>)
              </p>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-4 mt-5 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            Print Label{quantity > 1 ? `s (${quantity})` : ''}
          </button>
        </div>
      </div>
    </div>
  );
};
