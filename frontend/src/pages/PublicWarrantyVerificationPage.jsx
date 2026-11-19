import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import {
  ShieldCheck, ShieldAlert, AlertCircle, CheckCircle2, Shield,
  Calendar, Hash, PhoneCall, ExternalLink, ArrowRight, Lock
} from 'lucide-react';

export default function PublicWarrantyVerificationPage() {
  const { token } = useParams();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [errorStatus, setErrorStatus] = useState(null);

  useEffect(() => {
    async function verify() {
      setLoading(true);
      try {
        const res = await axios.get(`/api/registrations/verify/${token}`);
        if (res.data?.success) {
          setData(res.data.data);
        } else {
          setErrorStatus('REGISTRATION_NOT_FOUND');
        }
      } catch (err) {
        setErrorStatus('REGISTRATION_NOT_FOUND');
      } finally {
        setLoading(false);
      }
    }
    if (token) {
      verify();
    }
  }, [token]);

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 flex flex-col justify-center items-center">
      <div className="w-full max-w-xl space-y-6">
        {/* Top Brand Logo */}
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <img
              src="/assets/logo.png"
              alt="GS Vision"
              className="h-10 sm:h-12 w-auto mx-auto object-contain"
              onError={(e) => {
                e.target.style.display = 'none';
                e.target.nextSibling.style.display = 'flex';
              }}
            />
            <div className="hidden items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-[#0B192C] text-white flex items-center justify-center font-black">
                GS
              </div>
              <span className="font-black text-xl text-[#0B192C]">GS VISION</span>
            </div>
          </Link>
          <p className="text-xs font-bold uppercase tracking-widest text-sky-700">
            Official Hardware Warranty Verification
          </p>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="bg-white rounded-3xl shadow-xl border border-slate-200 p-12 text-center space-y-4">
            <div className="w-12 h-12 border-4 border-sky-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-xs font-bold text-slate-500">
              Verifying cryptographic digital warranty certificate...
            </p>
          </div>
        ) : errorStatus === 'REGISTRATION_NOT_FOUND' || !data ? (
          /* Registration Not Found State */
          <div className="bg-white rounded-3xl shadow-xl border border-rose-200 p-8 sm:p-10 text-center space-y-6 animate-in fade-in">
            <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto">
              <ShieldAlert className="w-10 h-10" />
            </div>

            <div className="space-y-1">
              <h2 className="text-2xl font-black text-rose-900">
                REGISTRATION NOT FOUND
              </h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No active registration record matches this security token, or this customer registration is still pending verification.
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-600 space-y-2">
              <p className="font-semibold">Have you recently purchased this product?</p>
              <p className="text-[11px] text-slate-500">
                You can activate your warranty right now by registering your serial number.
              </p>
              <Link
                to="/product-registration"
                className="inline-flex items-center gap-1.5 font-bold text-sky-600 hover:text-sky-800"
              >
                <span>Register this product now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="pt-2">
              <a
                href="tel:+918308209470"
                className="inline-flex items-center gap-2 bg-[#0B192C] hover:bg-sky-800 text-white text-xs font-bold px-6 py-3 rounded-xl transition-all"
              >
                <PhoneCall className="w-4 h-4 text-sky-400" />
                <span>Contact GS Vision Helpdesk</span>
              </a>
            </div>
          </div>
        ) : (
          /* Verified Product Card */
          <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden space-y-0 animate-in fade-in">
            {/* Status Header Banner */}
            <div
              className={`p-6 text-center space-y-2 ${
                data.warrantyStatus === 'ACTIVE WARRANTY'
                  ? 'bg-gradient-to-b from-emerald-600 to-emerald-700 text-white'
                  : 'bg-gradient-to-b from-rose-600 to-rose-700 text-white'
              }`}
            >
              <div className="inline-flex items-center justify-center w-12 h-12 bg-white/20 backdrop-blur-xs rounded-full mx-auto">
                {data.warrantyStatus === 'ACTIVE WARRANTY' ? (
                  <CheckCircle2 className="w-7 h-7 text-white" />
                ) : (
                  <AlertCircle className="w-7 h-7 text-white" />
                )}
              </div>
              <h2 className="text-2xl font-black tracking-tight">
                {data.warrantyStatus}
              </h2>
              <p className="text-xs text-white/80">
                {data.warrantyStatus === 'ACTIVE WARRANTY'
                  ? 'Genuine GS Vision Security Hardware covered under direct replacement warranty.'
                  : 'The manufacturer warranty period for this unit has concluded.'}
              </p>
            </div>

            {/* Product Specifications Grid */}
            <div className="p-6 sm:p-8 space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block">
                  Registration ID: {data.registrationId}
                </span>
                <h3 className="text-xl font-bold text-[#0B192C] mt-0.5">
                  {data.productName}
                </h3>
                <span className="text-xs text-sky-700 font-semibold">
                  Category: {data.category}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl space-y-0.5">
                  <span className="text-slate-400 font-medium block text-[11px]">Model Number</span>
                  <span className="font-mono font-bold text-slate-800 text-sm">{data.modelNumber}</span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl space-y-0.5">
                  <span className="text-slate-400 font-medium block text-[11px]">Serial Number</span>
                  <span className="font-mono font-bold text-[#0B192C] text-sm tracking-wider">{data.serialNumber}</span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl space-y-0.5">
                  <span className="text-slate-400 font-medium block text-[11px]">Warranty Start</span>
                  <span className="font-bold text-slate-700">
                    {new Date(data.warrantyStartDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </span>
                </div>

                <div
                  className={`p-3 rounded-xl space-y-0.5 border ${
                    data.warrantyStatus === 'ACTIVE WARRANTY'
                      ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50/60 border-rose-200 text-rose-900'
                  }`}
                >
                  <span className="font-medium block text-[11px] opacity-80">Warranty Expiry</span>
                  <span className="font-black text-sm">
                    {new Date(data.warrantyEndDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </span>
                </div>
              </div>

              {/* Privacy Notice */}
              <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl flex items-start gap-2.5 text-[11px] text-slate-500">
                <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <p>
                  <span className="font-bold text-slate-700">Privacy Safeguard:</span> Customer personal details (name, phone, address) are cryptographically protected and not exposed on public scans.
                </p>
              </div>

              {/* Actions */}
              <div className="space-y-3 pt-2">
                {data.warrantyStatus === 'ACTIVE WARRANTY' ? (
                  <Link
                    to={`/warranty-claim?serial=${encodeURIComponent(data.serialNumber)}`}
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#0B192C] hover:bg-sky-800 text-white font-bold text-xs py-3 rounded-xl shadow-md transition-all"
                  >
                    <Shield className="w-4 h-4 text-sky-400" />
                    <span>Submit Warranty Claim for this Product</span>
                  </Link>
                ) : (
                  <Link
                    to={`/warranty-claim?serial=${encodeURIComponent(data.serialNumber)}`}
                    className="w-full inline-flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs py-3 rounded-xl shadow-md transition-all"
                  >
                    <span>Request Paid Out-of-Warranty Service</span>
                  </Link>
                )}

                <div className="flex items-center justify-center gap-4 text-xs text-slate-500 pt-1">
                  <a
                    href="tel:+918308209470"
                    className="hover:text-sky-600 font-bold inline-flex items-center gap-1"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>Call Support: +91 83082 09470</span>
                  </a>
                  <span>•</span>
                  <Link to="/products" className="hover:text-sky-600 font-medium">
                    Catalog
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
