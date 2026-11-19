import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck, Target, Eye, Award, CheckCircle2,
  Users, MapPin, PhoneCall, Cpu, Truck
} from 'lucide-react';
import { useWebsite } from '../context/WebsiteContext';

export default function AboutPage() {
  const { settings, openEnquiryModal } = useWebsite();

  return (
    <div className="bg-slate-50 min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Hero Header */}
        <div className="bg-[#0B192C] text-white rounded-3xl p-8 sm:p-14 shadow-xl text-center max-w-4xl mx-auto space-y-4">
          <span className="text-xs font-bold uppercase tracking-wider text-sky-400 bg-sky-500/20 px-3.5 py-1 rounded-full border border-sky-400/30">
            About GS Vision
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Smart Vision. Smart Security.
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Engineering high-clarity CCTV cameras, pure copper regulated power supplies, and 200+ surveillance accessories with zero minimum order quantity.
          </p>
        </div>

        {/* Corporate Profile Card */}
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-2xl font-bold text-[#0B192C]">
              Enterprise Surveillance Engineering & Supply
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Headquartered at <strong>Orange Corner, Sangamner, Maharashtra</strong>, GS Vision is dedicated to providing high-reliability electronic security hardware for installers, security system integrators, and commercial enterprises.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              We understand the critical vulnerabilities that occur during real-world CCTV installations: night-vision power dropouts, ground loop hums, video signal attenuation over long distances, and compatibility lock-ins. Every GS Vision product is engineered to systematically eliminate these points of failure.
            </p>

            <div className="pt-2">
              <button
                onClick={() => openEnquiryModal()}
                className="px-6 py-3 bg-[#0B192C] hover:bg-sky-800 text-white font-bold text-xs sm:text-sm rounded-xl transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <PhoneCall className="w-4 h-4 text-sky-400" />
                <span>Partner With GS Vision</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900 border-b pb-2">
              Hardware Highlights at a Glance
            </h3>
            <div className="space-y-3 text-xs sm:text-sm text-slate-700">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>100% Pure Copper:</strong> Transformers with electrolytic copper coils for zero power ripple.</span>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>Universal DVR Support:</strong> 4-in-1 video signaling compatible with CP Plus, Dahua, Hikvision, etc.</span>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>Zero MOQ:</strong> Wholesale dealer rates available without minimum order barriers.</span>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>Direct Warranty:</strong> 2-Year official replacement turnaround on cameras and power supplies.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Vision & Mission */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-xs space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center border border-sky-100">
              <Eye className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-[#0B192C]">Our Vision</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              To be India’s most trusted and accessible smart security hardware provider, ensuring that every home, commercial enterprise, and off-grid remote property has access to dependable 24/7 surveillance with uncompromised clarity and universal hardware compatibility.
            </p>
          </div>

          <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-xs space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center border border-sky-100">
              <Target className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-[#0B192C]">Our Mission</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              To engineer and supply high-precision CCTV hardware with true-color night vision, pure copper power systems, and rugged all-weather durability while supporting dealers and installers with transparent wholesale pricing and immediate replacement guarantees.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
