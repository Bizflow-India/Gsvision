import React from 'react';
import {
  ShieldCheck, Cpu, CheckCircle2, Truck, Wrench, Clock,
  DollarSign, RefreshCw
} from 'lucide-react';

export default function WhyChooseUs() {
  const points = [
    {
      icon: Cpu,
      title: 'High-Purity Copper Transformer SMPS',
      desc: 'We never cut corners on power supplies. 100% pure copper coil windings deliver rock-solid 12V voltage regulation, preventing camera video line flicker, night dropouts, and thermal burnouts.'
    },
    {
      icon: ShieldCheck,
      title: 'Universal 4-in-1 DVR Compatibility',
      desc: 'Our cameras support TVI, AHD, CVI, and CVBS analog formats. Effortlessly install GS Vision cameras with existing DVR setups from CP Plus, Hikvision, Dahua, or any OEM recorder.'
    },
    {
      icon: DollarSign,
      title: 'Zero MOQ Wholesale Pricing',
      desc: 'Whether you need 2 cameras for a residential repair or 500 units for an industrial township project, access factory-direct wholesale pricing without restrictive minimum order barriers.'
    },
    {
      icon: RefreshCw,
      title: '2-Year Direct Replacement Warranty',
      desc: 'Our confidence in our manufacturing quality is backed by a rapid 2-year replacement guarantee handled directly through our Maharashtra hub.'
    }
  ];

  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Heading & Narrative */}
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-600 bg-sky-50 px-3 py-1 rounded-full border border-sky-200">
              <span>Why GS Vision?</span>
            </div>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#0B192C] tracking-tight leading-tight">
              Engineering Hardware You Can Trust In The Toughest Conditions
            </h2>

            <p className="text-sm text-slate-600 leading-relaxed">
              In security surveillance, reliability is non-negotiable. GS Vision combines robust optical sensors, heavy-gauge copper coils, and weatherproof IP66/IP67 housings to ensure zero surveillance blind spots 24 hours a day, 365 days a year.
            </p>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <div className="flex items-center gap-2 text-sky-700 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 text-sky-600 shrink-0" />
                <span>Over 200+ CCTV Accessories Ready in Stock</span>
              </div>
              <p className="text-xs text-slate-500 pl-7">
                Connectors, baluns, junction boxes, racks, cables, power cords, and PoE adapters dispatched daily across India.
              </p>
            </div>
          </div>

          {/* Right Column: 4 Feature Cards */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {points.map((p, idx) => {
              const Icon = p.icon;
              return (
                <div
                  key={idx}
                  className="p-5 rounded-2xl border border-slate-200 hover:border-sky-300 hover:shadow-lg transition-all bg-white flex flex-col justify-between"
                >
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center mb-3.5 border border-sky-100">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">{p.title}</h3>
                    <p className="text-xs text-slate-500 mt-2 leading-relaxed">{p.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
