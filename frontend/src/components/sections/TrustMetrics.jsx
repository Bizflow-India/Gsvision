import React from 'react';
import { ShieldCheck, Cpu, Truck, CheckCircle2, Award, Zap } from 'lucide-react';

export default function TrustMetrics() {
  const metrics = [
    {
      icon: Cpu,
      title: '100% Pure Copper Coils',
      desc: 'High conductivity copper transformers in SMPS and solid copper conductors in cables.'
    },
    {
      icon: ShieldCheck,
      title: 'Universal DVR Support',
      desc: 'Seamless compatibility with CP Plus, Hikvision, Dahua, and GS Vision video recorders.'
    },
    {
      icon: Truck,
      title: 'Pan-India Express Dispatch',
      desc: 'Same-day order dispatch for dealers, installers, and bulk projects with transit insurance.'
    },
    {
      icon: Award,
      title: '2-Year Direct Warranty',
      desc: 'Hassle-free replacement guarantee on manufacturing defects across all camera lines.'
    }
  ];

  return (
    <div className="bg-white border-y border-slate-200 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {metrics.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="flex items-start gap-3.5 p-3 rounded-xl hover:bg-slate-50 transition-colors"
              >
                <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0 border border-sky-100">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#0B192C]">{item.title}</h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
