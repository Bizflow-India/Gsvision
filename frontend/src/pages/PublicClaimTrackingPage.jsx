import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, ShieldCheck, CheckCircle2, Clock, AlertCircle,
  Wrench, Phone, Calendar, Hash, ArrowLeft, RefreshCw, FileText,
  ArrowRight, Sparkles, Package, QrCode, Camera, ScanLine, Smartphone
} from 'lucide-react';
import QrScannerModal from '../components/common/QrScannerModal';

import { getApiBaseUrl } from '../services/api';

const API_BASE = getApiBaseUrl();

export default function PublicClaimTrackingPage() {
  const navigate = useNavigate();

  const [claimId, setClaimId] = useState('');
  const [mobile, setMobile] = useState('');
  const [loading, setLoading] = useState(false);
  const [claim, setClaim] = useState(null);
  const [unitFound, setUnitFound] = useState(null);
  const [error, setError] = useState(null);

  // QR Scanner Modal State
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scanNotice, setScanNotice] = useState(null);

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!claimId.trim() || !mobile.trim()) {
      setError('Please provide both Claim ID (or Serial Number) and Registered Mobile Number.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setClaim(null);
      setUnitFound(null);

      const res = await fetch(`${API_BASE}/public/warranty/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ claimId: claimId.trim(), mobile: mobile.trim() })
      });

      const result = await res.json();

      if (result.success && result.claim) {
        setClaim(result.claim);
      } else if (result.success && result.noClaimYet && result.unit) {
        setUnitFound(result.unit);
      } else {
        setError(result.message || 'No matching claim record found. Please verify your Claim ID or Serial Number and Mobile Number.');
      }
    } catch (err) {
      console.error('Error tracking claim:', err);
      setError('Network error while looking up claim. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleScanSuccess = async (decodedText) => {
    setIsScannerOpen(false);
    if (!decodedText) return;

    const trimmed = decodedText.trim();
    let token = trimmed;

    // 1. If scanned text is a complete URL: extract token
    if (trimmed.includes('/warranty/')) {
      const parts = trimmed.split('/warranty/');
      token = parts[1].split('?')[0].split('#')[0].replace(/\/+$/, '');
    } else if (trimmed.includes('/product/warranty/')) {
      const parts = trimmed.split('/product/warranty/');
      token = parts[1].split('?')[0].split('#')[0].replace(/\/+$/, '');
    }

    // 2. Validate token or serial via backend
    try {
      setLoading(true);
      setScanNotice(`QR Code scanned! Verifying security token...`);

      // Check if it's a valid public warranty token
      const res = await fetch(`${API_BASE}/public/warranty/${encodeURIComponent(token)}`);
      const data = await res.json();

      if (data.success && data.product) {
        // Valid GS Vision product warranty token -> navigate directly
        navigate(`/warranty/${encodeURIComponent(token)}`);
      } else {
        // If not a token, check if it's a serial number
        setClaimId(trimmed.toUpperCase());
        setError(`Scanned code "${trimmed}" was filled into the form. Please enter your registered mobile number to view details.`);
      }
    } catch (err) {
      console.error('Error verifying scanned token:', err);
      // Fallback navigation
      navigate(`/warranty/${encodeURIComponent(token)}`);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'SUBMITTED':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
      case 'UNDER_REVIEW':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      case 'APPROVED':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      case 'IN_REPAIR':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/30';
      case 'REPLACEMENT_APPROVED':
        return 'bg-teal-500/10 text-teal-400 border-teal-500/30';
      case 'RESOLVED':
      case 'CLOSED':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
      case 'REJECTED':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <div className="min-h-screen bg-[#080E1A] text-slate-100 py-12 px-4 sm:px-6">
      <div className="max-w-xl w-full mx-auto space-y-6">
        {/* Navigation & Brand */}
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Home
          </Link>
          <div className="text-right">
            <span className="font-bold text-xs text-sky-400 tracking-wider uppercase block">
              GS VISION
            </span>
            <span className="text-[10px] text-slate-500">Warranty Claim & Serial Tracker</span>
          </div>
        </div>

        {/* Main Card: Option 1 (Scan) & Option 2 (Manual) */}
        <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-2xl backdrop-blur-md space-y-6">
          <div className="text-center space-y-1">
            <h1 className="text-xl font-bold text-white">Warranty & Claim Identification</h1>
            <p className="text-xs text-slate-400">
              Verify your security hardware, check remaining warranty coverage, or track active service claims.
            </p>
          </div>

          {scanNotice && (
            <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-300 text-xs flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-sky-400 animate-spin shrink-0" />
              <span>{scanNotice}</span>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* ========================================================= */}
          {/* OPTION 1: SCAN PRODUCT QR CODE                            */}
          {/* ========================================================= */}
          <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border border-sky-500/30 rounded-2xl p-5 text-center space-y-3 relative overflow-hidden group hover:border-sky-400/50 transition-all">
            <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/5 rounded-full blur-2xl group-hover:bg-sky-500/10 transition-colors"></div>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 text-[11px] font-bold uppercase tracking-wider">
              <QrCode className="w-3.5 h-3.5" />
              Instant Camera Scan
            </div>

            <div className="space-y-1 max-w-sm mx-auto">
              <h2 className="text-base font-bold text-white flex items-center justify-center gap-2">
                <Camera className="w-5 h-5 text-sky-400" />
                Scan Product QR Code
              </h2>
              <p className="text-xs text-slate-300/90 leading-relaxed">
                Scan the 2.5" x 2" QR code printed on your product box to view product details and warranty information instantly.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsScannerOpen(true)}
              className="w-full py-3.5 bg-gradient-to-r from-sky-600 via-blue-600 to-sky-600 hover:from-sky-500 hover:to-blue-500 text-white rounded-xl font-bold text-sm shadow-lg shadow-sky-600/25 flex items-center justify-center gap-2.5 transition-all transform active:scale-98 cursor-pointer"
            >
              <ScanLine className="w-5 h-5" />
              <span>SCAN PRODUCT QR CODE</span>
            </button>
          </div>

          {/* Divider */}
          <div className="relative flex items-center justify-center">
            <div className="border-t border-slate-800 w-full"></div>
            <span className="bg-slate-900 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 shrink-0">
              Or Enter Details Manually
            </span>
            <div className="border-t border-slate-800 w-full"></div>
          </div>

          {/* ========================================================= */}
          {/* OPTION 2: ENTER DETAILS MANUALLY                          */}
          {/* ========================================================= */}
          <form onSubmit={handleTrack} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Claim ID or Product Serial Number *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. GS20261811 or GS-WC-2026-00001"
                value={claimId}
                onChange={(e) => setClaimId(e.target.value.toUpperCase())}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono text-sm focus:outline-none focus:border-sky-500 uppercase"
              />
              <span className="text-[11px] text-slate-500 block mt-1">
                You can enter either your Claim ID (e.g. GS-WC-...) or Camera Serial Number.
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Registered Mobile Number *
              </label>
              <input
                type="tel"
                required
                placeholder="Enter 10-digit mobile number (e.g. 9604231760)"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-sky-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold text-sm border border-slate-700 flex items-center justify-center gap-2 disabled:opacity-50 transition-all cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Looking up claim & serial...
                </>
              ) : (
                <>
                  <Search className="w-4 h-4 text-sky-400" />
                  Track Claim Status
                </>
              )}
            </button>
          </form>
        </div>

        {/* CASE: PRODUCT FOUND BUT NO CLAIM SUBMITTED YET */}
        {unitFound && (
          <div className="bg-slate-900/90 rounded-3xl border border-sky-500/30 p-6 shadow-2xl backdrop-blur-md space-y-5 animate-in fade-in duration-300">
            <div className="bg-sky-500/10 border border-sky-500/30 rounded-2xl p-4 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-sm text-white">
                  Product Found With Active Warranty
                </h3>
                <p className="text-xs text-sky-200/80 mt-0.5">
                  No warranty claim has been submitted yet for this product unit.
                </p>
              </div>
            </div>

            {/* Product Card */}
            <div className="bg-slate-950/70 p-4 rounded-2xl border border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-mono block">
                    SERIAL NUMBER
                  </span>
                  <span className="font-mono text-base font-bold text-white bg-slate-800 px-2.5 py-0.5 rounded">
                    {unitFound.serialNumber}
                  </span>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  {unitFound.warrantyStatus || 'ACTIVE'}
                </span>
              </div>

              <div className="space-y-1 text-xs">
                <p className="font-semibold text-slate-200 text-sm">{unitFound.productName}</p>
                <p className="text-slate-400 font-mono">Model: {unitFound.modelNumber}</p>
                {unitFound.customerName && (
                  <p className="text-slate-400">Registered Owner: <span className="text-white font-medium">{unitFound.customerName}</span></p>
                )}
                {unitFound.warrantyEndDate && (
                  <p className="text-slate-400">
                    Warranty Valid Until: <span className="text-emerald-400 font-medium">{new Date(unitFound.warrantyEndDate).toLocaleDateString('en-IN')}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Action Prompt */}
            <div className="space-y-2">
              <p className="text-xs text-slate-400 leading-relaxed text-center">
                If your camera or hardware is experiencing any technical defect, you can submit your first warranty claim right now.
              </p>
              <Link
                to={`/warranty/${unitFound.qrToken}`}
                className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-2xl font-bold text-sm shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all transform active:scale-98"
              >
                <ShieldCheck className="w-5 h-5" />
                View Warranty & Submit Claim
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}

        {/* CASE: CLAIM FOUND & TRACKED */}
        {claim && (
          <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-2xl backdrop-blur-md space-y-6 animate-in fade-in duration-300">
            {/* Top Info */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-mono block">
                  CLAIM IDENTIFIER
                </span>
                <span className="font-mono text-lg font-bold text-white">
                  {claim.claimId}
                </span>
                <p className="text-xs text-slate-400 mt-0.5">
                  Submitted on {new Date(claim.submittedAt).toLocaleDateString('en-IN')}
                </p>
              </div>

              <span
                className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusBadge(
                  claim.claimStatus
                )}`}
              >
                {claim.claimStatus}
              </span>
            </div>

            {/* Product Summary */}
            <div className="bg-slate-950/70 p-4 rounded-2xl border border-slate-800/80 flex items-center gap-3">
              <div className="w-14 h-14 rounded-xl bg-slate-800 border border-slate-700 p-1 shrink-0 flex items-center justify-center">
                <img
                  src={claim.productImage || '/assets/products/placeholder.jpg'}
                  alt={claim.productName}
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <p className="font-bold text-sm text-white">{claim.productName}</p>
                <p className="text-xs text-slate-400 font-mono">
                  Model: {claim.modelNumber} | S/N: {claim.serialNumber}
                </p>
                <p className="text-xs text-sky-400 mt-1">
                  Issue: {claim.issueCategory}
                </p>
              </div>
            </div>

            {/* Customer Message / Notes */}
            {claim.customerNotes && (
              <div className="p-3.5 bg-sky-950/30 rounded-xl border border-sky-800/40 text-xs text-sky-200">
                <strong className="text-sky-300 block mb-0.5">Technician Message to Customer:</strong>
                {claim.customerNotes}
              </div>
            )}

            {/* Replacement Details if approved */}
            {claim.replacementDetails && (
              <div className="p-3.5 bg-teal-950/30 rounded-xl border border-teal-800/40 text-xs text-teal-200">
                <strong className="text-teal-300 block mb-0.5">Replacement Hardware Issued:</strong>
                {claim.replacementDetails}
              </div>
            )}

            {/* Status History Timeline */}
            <div className="space-y-3">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-sky-400" />
                Service & Status Timeline
              </h3>

              <div className="space-y-2.5">
                {claim.statusHistory?.map((h, i) => (
                  <div
                    key={h.id || i}
                    className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-start gap-3 text-xs"
                  >
                    <div className="w-2 h-2 rounded-full bg-sky-400 shrink-0 mt-1.5"></div>
                    <div className="space-y-0.5 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white text-xs">{h.toStatus}</span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {new Date(h.createdAt).toLocaleDateString('en-IN')}
                        </span>
                      </div>
                      <p className="text-slate-400 text-[11px]">{h.note}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Support hotline */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-500">
              <span>Need help with this claim?</span>
              <a href="tel:+918308209470" className="text-sky-400 font-semibold hover:underline">
                Call +91 83082 09470
              </a>
            </div>
          </div>
        )}
      </div>

      {/* REAL-TIME BROWSER-BASED QR CODE SCANNER MODAL */}
      <QrScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={handleScanSuccess}
      />
    </div>
  );
}
