import React from 'react';

interface UnifiedStickerCardProps {
  id?: string;
  identifierLabel: string;
  identifierValue: string;
  productName: string;
  productModel: string;
  qrCodeDataUrl: string;
  statusLabel?: string;
  statusTone?: 'emerald' | 'blue' | 'amber' | 'rose' | 'slate';
  compact?: boolean;
}

const toneClasses: Record<NonNullable<UnifiedStickerCardProps['statusTone']>, string> = {
  emerald: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  blue: 'bg-blue-100 text-blue-800 border-blue-300',
  amber: 'bg-amber-100 text-amber-800 border-amber-300',
  rose: 'bg-rose-100 text-rose-800 border-rose-300',
  slate: 'bg-slate-100 text-slate-800 border-slate-300',
};

export const UnifiedStickerCard: React.FC<UnifiedStickerCardProps> = ({
  id,
  identifierLabel,
  identifierValue,
  productName,
  productModel,
  qrCodeDataUrl,
  statusTone = 'emerald',
  compact = false,
}) => {
  return (
    <div
      id={id}
      className={`bg-white border-2 border-slate-900 rounded-xl shadow-lg print:border-black print:shadow-none text-slate-900 flex flex-col justify-between ${
        compact
          ? 'w-full p-2 min-h-[175px]'
          : 'w-[300px] p-2.5 print:w-[2.2in] print:p-1.5'
      }`}
    >
      {/* Header: Brand on Left, ID + Model No stacked on Right */}
      <div className="flex items-center justify-between gap-2 border-b-2 border-slate-900 pb-1 mb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <img
            src="/logo-icon.png"
            alt="GS Vision"
            className={compact ? 'w-4 h-4 object-contain shrink-0' : 'w-6 h-6 object-contain print:w-5 print:h-5 shrink-0'}
          />
          <div className="min-w-0">
            <h4 className={`font-extrabold tracking-tight leading-none text-slate-900 whitespace-nowrap ${compact ? 'text-[10px]' : 'text-[11px]'}`}>
              GS VISION
            </h4>
            <span className="text-[7px] uppercase tracking-wide text-slate-500 font-bold leading-none block mt-0.5 whitespace-nowrap">
              GENUINE CCTV
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end gap-0.5 shrink-0">
          <span
            title={identifierLabel}
            className={`font-mono font-extrabold px-1.5 py-0.5 rounded border uppercase whitespace-nowrap leading-none ${
              compact ? 'text-[7.5px]' : 'text-[8.5px]'
            } ${toneClasses[statusTone]}`}
          >
            {identifierValue}
          </span>
          <span
            title={productName}
            className={`font-mono font-bold text-slate-800 uppercase whitespace-nowrap leading-none ${
              compact ? 'text-[8px]' : 'text-[9px]'
            }`}
          >
            {productModel}
          </span>
        </div>
      </div>

      {/* Body: Large Centered QR Code */}
      <div className="flex-1 flex flex-col items-center justify-center">
        <img
          src={qrCodeDataUrl}
          alt={identifierValue}
          className={compact ? 'w-28 h-28 object-contain' : 'w-36 h-36 object-contain print:w-32 print:h-32'}
        />
        <span className="text-[7px] text-slate-600 font-bold uppercase tracking-wider mt-0.5 text-center">
          Scan to Verify
        </span>
      </div>
    </div>
  );
};
