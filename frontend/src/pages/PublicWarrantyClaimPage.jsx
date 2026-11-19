import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import {
  FileWarning, Shield, CheckCircle2, AlertCircle, Search, Upload,
  Phone, Mail, MessageSquare, Video, ArrowRight, Clock, HelpCircle
} from 'lucide-react';

export default function PublicWarrantyClaimPage() {
  const [searchParams] = useSearchParams();
  const initialSerial = searchParams.get('serial') || '';

  // Lookup state
  const [identifier, setIdentifier] = useState(initialSerial);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [verifiedProduct, setVerifiedProduct] = useState(null);
  const [lookupError, setLookupError] = useState('');

  // Claim Form state
  const [formData, setFormData] = useState({
    customerName: '',
    mobile: '',
    email: '',
    issueCategory: 'Power Issue',
    problemDescription: '',
    preferredContactMethod: 'MOBILE',
    videoUrl: ''
  });

  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [claimSuccess, setClaimSuccess] = useState(null);

  // Auto lookup if serial query param is present
  useEffect(() => {
    if (initialSerial) {
      handleLookup(initialSerial);
    }
  }, [initialSerial]);

  const handleLookup = async (queryToSearch) => {
    const q = queryToSearch || identifier;
    if (!q || !q.trim()) return;

    setLookupLoading(true);
    setLookupError('');
    setVerifiedProduct(null);

    try {
      const res = await axios.get('/api/registrations/lookup', {
        params: { identifier: q.trim() }
      });
      if (res.data?.success) {
        setVerifiedProduct(res.data.data);
      }
    } catch (err) {
      setLookupError(
        err.response?.data?.message ||
        'No registered product found for this Serial Number or Registration ID.'
      );
    } finally {
      setLookupLoading(false);
    }
  };

  const handleLookupSubmit = (e) => {
    e.preventDefault();
    handleLookup(identifier);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    setUploadedFiles(files);
  };

  const handleSubmitClaim = async (e) => {
    e.preventDefault();
    if (!verifiedProduct) return;

    setSubmitLoading(true);
    setSubmitError('');

    try {
      const payload = new FormData();
      payload.append('serialNumber', verifiedProduct.serialNumber);
      payload.append('customerName', formData.customerName.trim());
      payload.append('mobile', formData.mobile.trim());
      if (formData.email) payload.append('email', formData.email.trim());
      payload.append('issueCategory', formData.issueCategory);
      payload.append('problemDescription', formData.problemDescription.trim());
      payload.append('preferredContactMethod', formData.preferredContactMethod);
      if (formData.videoUrl) payload.append('videoUrl', formData.videoUrl.trim());

      uploadedFiles.forEach((file) => {
        payload.append('photos', file);
      });

      const res = await axios.post('/api/claims/public', payload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data?.success) {
        setClaimSuccess(res.data.data);
      }
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Failed to submit warranty claim.');
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Banner Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-100 text-sky-800 text-xs font-bold uppercase tracking-wider">
            <FileWarning className="w-4 h-4 text-sky-600" />
            <span>Official Warranty Support</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0B192C] tracking-tight">
            Submit a Warranty Claim
          </h1>
          <p className="text-sm text-slate-600 max-w-xl mx-auto">
            Experience fast, professional service backed by GS Vision’s direct hardware replacement warranty.
          </p>
        </div>

        {/* Claim Success Screen */}
        {claimSuccess ? (
          <div className="bg-white rounded-3xl shadow-xl border border-slate-200 p-8 text-center space-y-6 animate-in fade-in">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-1">
              <h2 className="text-2xl font-black text-[#0B192C]">
                Warranty Claim Ticket Created!
              </h2>
              <p className="text-xs text-slate-500">
                Your service claim has been logged in our system and assigned to technical review.
              </p>
            </div>

            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 max-w-md mx-auto space-y-2 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-slate-400 font-medium">Claim Reference ID:</span>
                <span className="font-mono font-black text-sky-700 text-sm">{claimSuccess.claimId}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Product Serial:</span>
                <span className="font-mono font-bold text-slate-800">{claimSuccess.serialNumber}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Warranty Status:</span>
                <span className="font-bold text-emerald-700">{claimSuccess.warrantyStatusAtClaim}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Initial Status:</span>
                <span className="font-bold text-sky-800 bg-sky-100 px-2 py-0.5 rounded-md">
                  {claimSuccess.claimStatus}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Our hardware support engineer will contact you on your registered mobile number within 24 business hours to coordinate inspection and replacement.
            </p>

            <div className="pt-2">
              <Link
                to="/"
                className="inline-flex items-center gap-2 bg-[#0B192C] hover:bg-sky-800 text-white text-xs font-bold px-6 py-3 rounded-xl transition-all"
              >
                <span>Return to Homepage</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Step 1: Product Identification */}
            <div className="bg-white rounded-3xl shadow-xl border border-slate-200 p-6 sm:p-8 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <Search className="w-5 h-5 text-sky-600" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  1. Identify Your Product
                </h3>
              </div>

              <form onSubmit={handleLookupSubmit} className="space-y-3">
                <label className="block text-xs font-bold text-slate-700">
                  Enter Serial Number or Registration ID:
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value.toUpperCase().trim())}
                    placeholder="e.g. GSV2026B4009871 or GSV-REG-2026-..."
                    className="flex-1 px-4 py-2.5 border border-slate-300 rounded-xl font-mono text-sm uppercase focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                  />
                  <button
                    type="submit"
                    disabled={lookupLoading}
                    className="bg-[#0B192C] hover:bg-sky-800 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {lookupLoading ? 'Checking...' : 'Verify Hardware'}
                  </button>
                </div>
              </form>

              {/* Lookup Error */}
              {lookupError && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                  <span>{lookupError}</span>
                </div>
              )}

              {/* Verified Product Card */}
              {verifiedProduct && (
                <div className="mt-4 p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 animate-in fade-in">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-mono text-slate-400 block font-bold">
                        {verifiedProduct.registrationId}
                      </span>
                      <h4 className="text-sm font-bold text-[#0B192C]">
                        {verifiedProduct.productName}
                      </h4>
                      <p className="text-xs text-slate-500 font-mono">
                        Model: {verifiedProduct.modelNumber} • S/N: {verifiedProduct.serialNumber}
                      </p>
                    </div>

                    <div>
                      {verifiedProduct.warrantyStatus === 'ACTIVE' || verifiedProduct.warrantyStatus === 'EXPIRING_SOON' ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Active Warranty</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>Warranty Expired</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {verifiedProduct.warrantyStatus === 'EXPIRED' && (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
                      <strong>Note:</strong> Standard warranty coverage expired on {new Date(verifiedProduct.warrantyEndDate).toLocaleDateString('en-IN')}. You may still submit this claim for out-of-warranty inspection and paid service estimation.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step 2: Claim Form Details */}
            {verifiedProduct && (
              <form onSubmit={handleSubmitClaim} className="bg-white rounded-3xl shadow-xl border border-slate-200 p-6 sm:p-8 space-y-6 animate-in fade-in">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <FileWarning className="w-5 h-5 text-sky-600" />
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                    2. Describe the Problem & Contact Information
                  </h3>
                </div>

                {submitError && (
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                    <span>{submitError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Your Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="customerName"
                      required
                      value={formData.customerName}
                      onChange={handleChange}
                      placeholder="e.g. Mahesh Patil"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Mobile Number <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="tel"
                      name="mobile"
                      required
                      pattern="[0-9]{10}"
                      value={formData.mobile}
                      onChange={handleChange}
                      placeholder="10-digit mobile number"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Email Address</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="name@example.com"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Issue Category <span className="text-rose-500">*</span>
                    </label>
                    <select
                      name="issueCategory"
                      value={formData.issueCategory}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl bg-white font-bold text-slate-800 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                    >
                      <option value="Power Issue">Power Issue / No Power</option>
                      <option value="Video Signal Loss">Video Signal Loss / Black Screen</option>
                      <option value="Night Vision Blur">Night Vision / IR LED Failure</option>
                      <option value="Audio Distortion">Audio / Mic Distortion</option>
                      <option value="Physical Damage">Physical / Water Ingress Damage</option>
                      <option value="Firmware / Network">Network / PTZ Rotation Issue</option>
                      <option value="Other">Other Hardware Issue</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">
                      Detailed Problem Description <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      name="problemDescription"
                      rows="3"
                      required
                      value={formData.problemDescription}
                      onChange={handleChange}
                      placeholder="Please describe exactly what happens (e.g. camera power LED stays red, or night vision drops after 10 mins)..."
                      className="w-full p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">
                      Upload Photos of Defect / Hardware (Optional, up to 4 files)
                    </label>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleFileChange}
                      className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100 cursor-pointer"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Video Link (Optional YouTube / Google Drive)
                    </label>
                    <input
                      type="url"
                      name="videoUrl"
                      value={formData.videoUrl}
                      onChange={handleChange}
                      placeholder="https://drive.google.com/..."
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Preferred Contact Method
                    </label>
                    <div className="flex items-center gap-3 pt-1">
                      {['MOBILE', 'WHATSAPP', 'EMAIL'].map((m) => (
                        <label key={m} className="flex items-center gap-1.5 cursor-pointer font-bold text-slate-700">
                          <input
                            type="radio"
                            name="preferredContactMethod"
                            value={m}
                            checked={formData.preferredContactMethod === m}
                            onChange={handleChange}
                            className="text-sky-600 focus:ring-sky-500"
                          />
                          <span>{m}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end">
                  <button
                    type="submit"
                    disabled={submitLoading}
                    className="inline-flex items-center gap-2 bg-[#0B192C] hover:bg-sky-800 text-white font-bold text-xs px-8 py-3.5 rounded-xl shadow-lg transition-all cursor-pointer disabled:opacity-50"
                  >
                    <FileWarning className="w-4 h-4 text-sky-400" />
                    <span>{submitLoading ? 'Submitting Claim...' : 'Submit Warranty Claim'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
