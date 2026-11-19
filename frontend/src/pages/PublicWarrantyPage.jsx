import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ShieldCheck, AlertTriangle, CheckCircle2, Clock, ShieldAlert,
  HelpCircle, Calendar, Hash, Phone, Mail, FileText, Upload,
  AlertCircle, Check, ArrowRight, ExternalLink, Camera, Wrench, Search
} from 'lucide-react';

import { getApiBaseUrl } from '../services/api';

const API_BASE = getApiBaseUrl();

export default function PublicWarrantyPage() {
  const { token } = useParams();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  // Claim Modal State
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [submittingClaim, setSubmittingClaim] = useState(false);
  const [claimSuccess, setClaimSuccess] = useState(null);
  const [claimError, setClaimError] = useState(null);

  // Form State
  const [customerName, setCustomerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [issueCategory, setIssueCategory] = useState('');
  const [problemDescription, setProblemDescription] = useState('');
  const [issueOccurredDate, setIssueOccurredDate] = useState(new Date().toISOString().split('T')[0]);
  const [invoiceFile, setInvoiceFile] = useState(null);
  const [invoiceFileName, setInvoiceFileName] = useState('');

  useEffect(() => {
    fetchWarrantyDetails();
  }, [token]);

  const fetchWarrantyDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`${API_BASE}/public/warranty/${token}`);
      const result = await res.json();

      if (res.status === 404 || !result.success) {
        setError(result.message || 'PRODUCT NOT FOUND. Invalid or unrecognized QR Code.');
        setData(null);
      } else {
        setData(result);
      }
    } catch (err) {
      console.error('Error fetching warranty details:', err);
      setError('Unable to verify warranty details at this moment. Please check your internet connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setClaimError('Invoice file size exceeds 5MB limit.');
        return;
      }
      setInvoiceFile(file);
      setInvoiceFileName(file.name);
      setClaimError(null);
    }
  };

  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    setClaimError(null);

    if (!invoiceFile) {
      setClaimError('Original purchase bill / invoice upload is strictly mandatory.');
      return;
    }

    if (!mobile || mobile.replace(/\D/g, '').length < 10) {
      setClaimError('Please provide a valid 10-digit mobile number.');
      return;
    }

    try {
      setSubmittingClaim(true);
      const formData = new FormData();
      formData.append('customerName', customerName);
      formData.append('mobile', mobile);
      formData.append('email', email);
      formData.append('issueCategory', issueCategory);
      formData.append('problemDescription', problemDescription);
      formData.append('issueOccurredDate', issueOccurredDate);
      formData.append('invoice', invoiceFile);

      const res = await fetch(`${API_BASE}/public/warranty/${token}/claim`, {
        method: 'POST',
        body: formData
      });

      const result = await res.json();

      if (res.status === 409 || result.alreadyClaimed) {
        // STRICT INVARIANT TRIGGERED: Re-fetch and show already claimed view
        setClaimError(result.message || 'WARRANTY ALREADY CLAIMED for this product.');
        fetchWarrantyDetails();
        setShowClaimModal(false);
      } else if (result.success) {
        setClaimSuccess(result.claim);
        setShowClaimModal(false);
        fetchWarrantyDetails();
      } else {
        setClaimError(result.message || 'Failed to submit warranty claim.');
      }
    } catch (err) {
      setClaimError(err.message || 'Network error while submitting warranty claim.');
    } finally {
      setSubmittingClaim(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-slate-800 text-white rounded-3xl p-8 max-w-md w-full text-center space-y-4 shadow-2xl border border-slate-700">
          <div className="w-12 h-12 border-3 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-300 font-medium">Verifying Product QR Code...</p>
          <span className="text-xs text-slate-500 font-mono">{token}</span>
        </div>
      </div>
    );
  }

  // CASE 1: PRODUCT NOT FOUND
  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-slate-800 text-white rounded-3xl p-8 max-w-md w-full text-center space-y-5 shadow-2xl border border-rose-500/30">
          <div className="w-16 h-16 bg-rose-500/20 text-rose-400 rounded-2xl flex items-center justify-center mx-auto border border-rose-500/30">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">PRODUCT NOT FOUND</h2>
            <p className="text-sm text-slate-400 mt-2">
              {error || 'This QR Code is invalid or not registered in the GS Vision security database.'}
            </p>
          </div>
          <div className="p-4 bg-slate-900/60 rounded-2xl border border-slate-700/60 text-xs text-slate-300 space-y-1">
            <p className="font-semibold text-white">GS Computer / GS Vision Support</p>
            <p>Hotline: +91 83082 09470</p>
            <p>Email: contact@gsvision.com</p>
          </div>
          <Link
            to="/"
            className="block w-full py-3 bg-sky-600 hover:bg-sky-500 rounded-xl text-sm font-semibold transition-colors text-white"
          >
            Visit Official Website
          </Link>
        </div>
      </div>
    );
  }

  const { product, status, existingClaim, eligibleForClaim } = data;

  return (
    <div className="min-h-screen bg-[#080E1A] text-slate-100 py-8 px-4 sm:px-6 flex flex-col justify-between">
      <div className="max-w-xl w-full mx-auto space-y-6">
        {/* Header Branding */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" />
            Official GS Vision Product Verification
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">
            GS VISION SECURITY
          </h1>
          <p className="text-xs text-slate-400">
            Smart Vision • Smart Security • Genuine Hardware Verification
          </p>
        </div>

        {/* Claim Success Banner */}
        {claimSuccess && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-5 text-emerald-300 space-y-3 text-center">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
            <div>
              <h3 className="font-bold text-base text-white">Warranty Claim Submitted Successfully!</h3>
              <p className="text-xs text-emerald-200/80 mt-1">
                Your Claim ID is <strong className="font-mono text-white text-sm bg-emerald-950/80 px-2 py-0.5 rounded">{claimSuccess.claimId}</strong>
              </p>
            </div>
            <p className="text-xs text-emerald-300/90 leading-relaxed">
              Our technical inspection team has received your ticket and will verify your purchase invoice. You can track updates at any time.
            </p>
            <Link
              to="/warranty/track"
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold"
            >
              Track Claim Status
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Product Details Card */}
        <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 space-y-6 shadow-2xl backdrop-blur-md">
          {/* Top row: Image & Core Info */}
          <div className="flex items-start gap-4">
            <div className="w-24 h-24 rounded-2xl bg-slate-800 border border-slate-700/80 p-2 shrink-0 flex items-center justify-center overflow-hidden">
              <img
                src={product.productImage || '/assets/products/placeholder.jpg'}
                alt={product.productName}
                className="w-full h-full object-contain"
                onError={(e) => { e.target.src = '/assets/products/placeholder.jpg'; }}
              />
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-sky-400 uppercase tracking-wider">
                {product.category}
              </span>
              <h2 className="text-lg font-bold text-white leading-snug">
                {product.productName}
              </h2>
              <p className="text-xs text-slate-400 font-mono">
                Model: <span className="text-slate-200">{product.modelNumber}</span>
              </p>
              <div className="pt-1">
                <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-slate-200 bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700">
                  <Hash className="w-3 h-3 text-sky-400" />
                  S/N: {product.serialNumber}
                </span>
              </div>
            </div>
          </div>

          {/* DYNAMIC STATUS BADGE & ACTION SECTION */}
          <div className="pt-4 border-t border-slate-800/80">
            {/* CASE: NOT ACTIVATED */}
            {status === 'NOT_ACTIVATED' && (
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 text-center space-y-2">
                <div className="inline-flex items-center gap-1.5 text-amber-400 font-bold text-sm">
                  <Clock className="w-4 h-4" />
                  WARRANTY NOT YET ACTIVATED
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  This product unit is currently registered in warehouse inventory. The warranty will automatically activate upon verified customer delivery or offline sales registration.
                </p>
                <p className="text-xs text-slate-500 font-mono">
                  Unit ID: {product.unitId}
                </p>
              </div>
            )}

            {/* CASE: EXPIRED */}
            {status === 'EXPIRED' && (
              <div className="bg-rose-500/10 border border-rose-500/20 rounded-2xl p-4 text-center space-y-3">
                <div className="inline-flex items-center gap-1.5 text-rose-400 font-bold text-sm">
                  <Clock className="w-4 h-4" />
                  WARRANTY EXPIRED
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  The standard warranty period for this unit has expired on{' '}
                  <strong className="text-white">
                    {new Date(product.warrantyEndDate).toLocaleDateString('en-IN')}
                  </strong>
                  . Normal warranty claims are no longer accepted for this device.
                </p>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700"
                >
                  <Wrench className="w-3.5 h-3.5 text-sky-400" />
                  Request Paid Out-of-Warranty Repair
                </Link>
              </div>
            )}

            {/* CASE: STRICT 1:1 RULE - WARRANTY ALREADY CLAIMED */}
            {status === 'CLAIMED' && existingClaim && (
              <div className="bg-purple-500/10 border border-purple-500/30 rounded-2xl p-5 text-center space-y-4">
                <div className="inline-flex items-center gap-2 text-purple-300 font-bold text-sm bg-purple-950/80 px-3 py-1 rounded-full border border-purple-500/40">
                  <ShieldAlert className="w-4 h-4 text-purple-400" />
                  WARRANTY ALREADY CLAIMED
                </div>
                <p className="text-xs text-purple-200/90 leading-relaxed max-w-md mx-auto">
                  Warranty for this product has already been claimed. A new warranty claim cannot be submitted for the same product unit.
                </p>

                {/* Existing Claim Summary Card */}
                <div className="bg-slate-950/70 rounded-xl p-4 border border-slate-800 text-left space-y-2 font-sans">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">Claim ID:</span>
                    <span className="font-mono text-xs font-bold text-white bg-slate-800 px-2 py-0.5 rounded">
                      {existingClaim.claimId}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">Claim Status:</span>
                    <span className="text-xs font-bold text-purple-400 bg-purple-900/30 px-2 py-0.5 rounded border border-purple-500/30">
                      {existingClaim.claimStatus}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">Issue Category:</span>
                    <span className="text-xs text-slate-300">{existingClaim.issueCategory}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">Submitted Date:</span>
                    <span className="text-xs text-slate-400">
                      {new Date(existingClaim.submittedAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="pt-1 flex items-center justify-center gap-3">
                  <Link
                    to="/warranty/track"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold shadow-xs"
                  >
                    Track This Claim
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <a
                    href="tel:+918308209470"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold border border-slate-700"
                  >
                    <Phone className="w-3.5 h-3.5 text-sky-400" />
                    Call Support
                  </a>
                </div>
              </div>
            )}

            {/* CASE: ACTIVE WARRANTY - ELIGIBLE FOR FIRST-TIME CLAIM */}
            {status === 'ACTIVE' && eligibleForClaim && (
              <div className="space-y-4">
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div>
                      <p>ACTIVE WARRANTY</p>
                      <p className="text-[11px] font-normal text-slate-400">
                        Valid until {new Date(product.warrantyEndDate).toLocaleDateString('en-IN')} ({product.warrantyDurationMonths} Months Policy)
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-slate-800/40 rounded-2xl border border-slate-800 space-y-2 text-xs text-slate-300">
                  <p className="font-semibold text-white">Your product is eligible for warranty claim.</p>
                  <p className="text-slate-400">
                    If your camera or hardware has a manufacturing defect or technical fault, you can submit an official warranty service claim.
                  </p>
                </div>

                {/* Primary Button */}
                <button
                  onClick={() => { setClaimError(null); setShowClaimModal(true); }}
                  className="w-full py-3.5 bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white rounded-2xl font-bold text-sm shadow-lg shadow-sky-600/20 flex items-center justify-center gap-2 transition-all transform active:scale-98"
                >
                  <ShieldCheck className="w-5 h-5" />
                  CLAIM WARRANTY
                </button>
              </div>
            )}
          </div>

          {/* Detailed Verification Spec Table */}
          <div className="pt-4 border-t border-slate-800/80 space-y-2 text-xs">
            <h4 className="font-semibold text-slate-400 uppercase tracking-wider text-[10px]">
              Hardware Verification Specifications
            </h4>
            <div className="grid grid-cols-2 gap-2 text-slate-300">
              <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60">
                <span className="text-[10px] text-slate-500 block">SERIAL NUMBER</span>
                <span className="font-mono font-bold text-white">{product.serialNumber}</span>
              </div>
              <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60">
                <span className="text-[10px] text-slate-500 block">REGISTRATION IDENTIFIER</span>
                <span className="font-mono text-slate-200">{product.unitId}</span>
              </div>
              <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60">
                <span className="text-[10px] text-slate-500 block">PURCHASE DATE</span>
                <span className="text-slate-200">
                  {product.purchaseDate ? new Date(product.purchaseDate).toLocaleDateString('en-IN') : 'Verified Delivery'}
                </span>
              </div>
              <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60">
                <span className="text-[10px] text-slate-500 block">WARRANTY EXPIRES</span>
                <span className="text-slate-200">
                  {product.warrantyEndDate ? new Date(product.warrantyEndDate).toLocaleDateString('en-IN') : 'Pending Activation'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Support & Quick Links Footer */}
        <div className="flex items-center justify-between text-xs text-slate-500 px-2">
          <Link to="/warranty/track" className="hover:text-sky-400 transition-colors flex items-center gap-1">
            <Search className="w-3.5 h-3.5" />
            Track Existing Claim
          </Link>
          <a href="tel:+918308209470" className="hover:text-sky-400 transition-colors flex items-center gap-1">
            <Phone className="w-3.5 h-3.5" />
            Support: +91 83082 09470
          </a>
        </div>
      </div>

      {/* FIRST-TIME WARRANTY CLAIM MODAL */}
      {showClaimModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-xl w-full p-6 text-slate-100 shadow-2xl my-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="font-bold text-lg text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-sky-400" />
                  First-Time Warranty Claim Form
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Unit S/N: <span className="font-mono font-bold text-white">{product.serialNumber}</span>
                </p>
              </div>
              <button
                onClick={() => setShowClaimModal(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            {claimError && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{claimError}</span>
              </div>
            )}

            <form onSubmit={handleClaimSubmit} className="space-y-4">
              {/* Product Info (Auto-populated & Read-only) */}
              <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500 text-[10px]">PRODUCT MODEL</span>
                  <p className="font-medium text-slate-200 line-clamp-1">{product.productName}</p>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px]">MODEL NUMBER</span>
                  <p className="font-mono text-slate-200">{product.modelNumber}</p>
                </div>
              </div>

              {/* Customer Info */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-sky-400 uppercase tracking-wider">
                  1. Customer Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Patil"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Mobile Number *</label>
                    <input
                      type="tel"
                      required
                      placeholder="10-digit mobile"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Email Address (Optional)</label>
                  <input
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              {/* Fault & Problem Info */}
              <div className="space-y-3 pt-2 border-t border-slate-800">
                <h4 className="text-xs font-bold text-sky-400 uppercase tracking-wider">
                  2. Fault Diagnosis Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Problem Category *</label>
                    <select
                      required
                      value={issueCategory}
                      onChange={(e) => setIssueCategory(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-sky-500"
                    >
                      <option value="">Select Defect Category...</option>
                      <option value="Camera Not Working">Camera Not Working</option>
                      <option value="No Video Display">No Video Display</option>
                      <option value="Night Vision Problem">Night Vision Problem</option>
                      <option value="Recording Problem">Recording Problem</option>
                      <option value="Power Supply Problem">Power Supply Problem</option>
                      <option value="Network Connectivity Problem">Network Connectivity Problem</option>
                      <option value="DVR / NVR Problem">DVR / NVR Problem</option>
                      <option value="Hardware Fault">Hardware Fault</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">When did issue start?</label>
                    <input
                      type="date"
                      value={issueOccurredDate}
                      onChange={(e) => setIssueOccurredDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Detailed Problem Description *</label>
                  <textarea
                    required
                    rows="3"
                    placeholder="Explain the camera behavior, error symptoms, power status..."
                    value={problemDescription}
                    onChange={(e) => setProblemDescription(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-sky-500"
                  ></textarea>
                </div>
              </div>

              {/* Purchase Bill / Invoice Upload (MANDATORY) */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <h4 className="text-xs font-bold text-sky-400 uppercase tracking-wider flex items-center justify-between">
                  <span>3. Original Purchase Bill / Invoice *</span>
                  <span className="text-[10px] text-amber-400 font-normal">Mandatory for claim</span>
                </h4>

                <div className="border-2 border-dashed border-slate-700 rounded-2xl p-4 text-center hover:border-sky-500 transition-colors bg-slate-950/40">
                  <input
                    type="file"
                    id="invoice-upload"
                    accept="image/*,.pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <label htmlFor="invoice-upload" className="cursor-pointer block space-y-2">
                    <Upload className="w-6 h-6 text-sky-400 mx-auto" />
                    <p className="text-xs font-semibold text-white">
                      {invoiceFileName ? (
                        <span className="text-emerald-400 font-mono flex items-center justify-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          {invoiceFileName}
                        </span>
                      ) : (
                        'Click to upload Purchase Bill / Invoice'
                      )}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      PNG, JPG, or PDF up to 5MB
                    </p>
                  </label>
                </div>
              </div>

              {/* Notice */}
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-[11px] text-slate-400 leading-relaxed">
                By submitting this claim, you confirm that you are the lawful owner of Serial <strong>{product.serialNumber}</strong>. Each product unit allows only <strong>one warranty claim ticket</strong>.
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowClaimModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingClaim}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white text-xs font-bold shadow-md shadow-sky-600/30 disabled:opacity-50"
                >
                  {submittingClaim ? 'Submitting Claim...' : 'Submit Warranty Claim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
