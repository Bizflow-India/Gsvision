import React from 'react';
import { Phone, Mail, MapPin, Clock, ShieldCheck, UserCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useWebsite } from '../../context/WebsiteContext';

export default function TopBar() {
  const { settings, openEnquiryModal } = useWebsite();

  return (
    <div className="bg-[#070F1B] text-slate-300 text-xs border-b border-slate-800 hidden md:block">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between">
        {/* Left side: Contact info */}
        <div className="flex items-center gap-6">
          <a
            href={`tel:${settings?.phone || '+918308209470'}`}
            className="flex items-center gap-1.5 hover:text-sky-400 transition-colors font-medium"
          >
            <Phone className="w-3.5 h-3.5 text-sky-400" />
            <span>{settings?.phone || '+91 83082 09470'}</span>
          </a>

          <a
            href={`mailto:${settings?.email || 'sales@gsvision.com'}`}
            className="flex items-center gap-1.5 hover:text-sky-400 transition-colors"
          >
            <Mail className="w-3.5 h-3.5 text-sky-400" />
            <span>{settings?.email || 'sales@gsvision.com'}</span>
          </a>

          <div className="flex items-center gap-1.5 text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-sky-400" />
            <span>Sangamner, Maharashtra</span>
          </div>
        </div>

        {/* Right side: Quick links & Wholesale quote */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-slate-400">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>{settings?.workingHours || 'Mon - Sat: 9:30 AM - 7:30 PM'}</span>
          </div>

          <span className="text-slate-700">|</span>

          <button
            onClick={() => openEnquiryModal()}
            className="text-sky-400 hover:text-sky-300 font-semibold flex items-center gap-1 hover:underline cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Request Wholesale Quote</span>
          </button>

          <span className="text-slate-700">|</span>

          <Link
            to="/warranty/track"
            className="text-slate-300 hover:text-white flex items-center gap-1 transition-colors font-medium"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Track Warranty Claim</span>
          </Link>

          <span className="text-slate-700">|</span>

          <Link
            to="/admin/login"
            className="text-slate-400 hover:text-white flex items-center gap-1 transition-colors"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Dealer & Admin Portal</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
