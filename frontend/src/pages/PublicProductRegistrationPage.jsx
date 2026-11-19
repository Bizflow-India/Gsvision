import React, { useState } from 'react';
import axios from 'axios';
import {
  Shield, CheckCircle2, QrCode, Download, AlertCircle, FileText,
  Calendar, Phone, Mail, User, MapPin, Hash, Sparkles, ArrowRight
} from 'lucide-react';

export default function PublicProductRegistrationPage() {
  const [formData, setFormData] = useState({
    customerName: '',
    mobile: '',
    email: '',
    companyName: '',
    city: '',
    state: 'Maharashtra',
    pinCode: '',
    productName: '',
    category: 'CCTV Camera',
    modelNumber: '',
    serialNumber: '',
    purchaseDate: new Date().toISOString().split('T')[0],
    dealerName: '',
    invoiceNumber: ''
  });

  const [invoiceFile, setInvoiceFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successData, setSuccessData] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const payload = new FormData();
      Object.keys(formData).forEach(key => {
        if (formData[key] !== '') {
          payload.append(key, formData[key]);
        }
      });

      if (invoiceFile) {
        payload.append('invoice', invoiceFile);
      }

      const res = await axios.post('/api/registrations/public', payload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data?.success) {
        setSuccessData(res.data.data);
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
        'Registration could not be completed. Please check your serial number and inputs.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadQr = () => {
    if (!successData?.qrCodeDataUrl) return;
    const link = document.createElement('a');
    link.href = successData.qrCodeDataUrl;
    link.download = `GS-VISION-WARRANTY-QR-${successData.serialNumber}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Banner Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-100 text-sky-800 text-xs font-bold uppercase tracking-wider">
            <Shield className="w-4 h-4 text-sky-600" />
            <span>Official Hardware Authentication</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0B192C] tracking-tight">
            Register Your GS Vision Product
          </h1>
          <p className="text-sm text-slate-600 max-w-xl mx-auto">
            Activate your comprehensive replacement warranty, obtain your verifiable digital QR warranty certificate, and protect your security investment.
          </p>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-rose-700 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-500" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Success Card */}
        {successData ? (
          <div className="bg-white rounded-3xl shadow-xl border border-slate-200 p-8 text-center space-y-6 animate-in fade-in">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-1">
              <h2 className="text-2xl font-black text-[#0B192C]">
                Registration Submitted Successfully!
              </h2>
              <p className="text-xs text-slate-500">
                Your GS Vision warranty certificate has been generated and queued for activation.
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 max-w-sm mx-auto space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Digital Warranty QR Code
              </span>
              <img
                src={successData.qrCodeDataUrl}
                alt="Warranty QR Code"
                className="w-48 h-48 mx-auto bg-white p-2 rounded-xl border border-slate-200 shadow-xs"
              />
              <div className="text-xs font-mono font-bold text-slate-800">
                SN: {successData.serialNumber}
              </div>
              <div className="text-[11px] text-slate-500">
                Registration ID: <span className="font-bold text-sky-700">{successData.registrationId}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                onClick={handleDownloadQr}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#0B192C] hover:bg-sky-800 text-white text-xs font-bold px-6 py-3 rounded-xl shadow-md transition-all cursor-pointer"
              >
                <Download className="w-4 h-4 text-sky-400" />
                <span>Download Warranty QR Code</span>
              </button>

              <a
                href={successData.qrVerifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-bold px-6 py-3 rounded-xl border border-sky-200 transition-all"
              >
                <span>View Public Warranty Page</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl shadow-xl border border-slate-200 p-6 sm:p-10 space-y-8">
            {/* Step 1: Customer Details */}
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <User className="w-5 h-5 text-sky-600" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  1. Customer & Contact Details
                </h3>
              </div>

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
                    placeholder="e.g. Anand Kulkarni"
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
                    placeholder="yourname@gmail.com"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Company / Store Name (Optional)</label>
                  <input
                    type="text"
                    name="companyName"
                    value={formData.companyName}
                    onChange={handleChange}
                    placeholder="Business / Shop name"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">City / Town</label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    placeholder="e.g. Pune, Sangamner, Nashik"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">PIN Code</label>
                  <input
                    type="text"
                    name="pinCode"
                    value={formData.pinCode}
                    onChange={handleChange}
                    placeholder="422605"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* Step 2: Product & Serial Number */}
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <Shield className="w-5 h-5 text-sky-600" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  2. Product & Serial Identification
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Product Name / Description <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="productName"
                    required
                    value={formData.productName}
                    onChange={handleChange}
                    placeholder="e.g. 4MP ColorVu HD Bullet Camera"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Model Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="modelNumber"
                    required
                    value={formData.modelNumber}
                    onChange={handleChange}
                    placeholder="e.g. GS-CAM-B400"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-mono focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                  />
                </div>

                <div className="sm:col-span-2">
                  <div className="p-4 bg-sky-50/60 border border-sky-100 rounded-2xl space-y-1.5">
                    <label className="block font-bold text-[#0B192C]">
                      Product Serial Number (S/N) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="serialNumber"
                      required
                      value={formData.serialNumber}
                      onChange={(e) => setFormData(prev => ({ ...prev, serialNumber: e.target.value.toUpperCase().trim() }))}
                      placeholder="e.g. GSV2026B4009871"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-mono text-base font-bold tracking-wider uppercase bg-white focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                    />
                    <p className="text-[11px] text-slate-500">
                      Located on the barcode label on the bottom of the camera or on your retail packaging box.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 3: Purchase & Invoice */}
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <Calendar className="w-5 h-5 text-sky-600" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  3. Purchase & Invoice Verification
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Date of Purchase <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="purchaseDate"
                    required
                    max={new Date().toISOString().split('T')[0]}
                    value={formData.purchaseDate}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Dealer / Store Name</label>
                  <input
                    type="text"
                    name="dealerName"
                    value={formData.dealerName}
                    onChange={handleChange}
                    placeholder="Store / Distributor where purchased"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Upload Purchase Bill / Invoice (Optional but recommended)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    onChange={(e) => setInvoiceFile(e.target.files[0] || null)}
                    className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100 cursor-pointer"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Supports JPG, PNG, PDF formats up to 10MB.
                  </p>
                </div>
              </div>
            </div>

            {/* Submission CTA */}
            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-[11px] text-slate-500 max-w-sm">
                By submitting this registration, you activate GS Vision's 2-Year Comprehensive Direct Replacement Warranty.
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#0B192C] hover:bg-sky-800 text-white font-bold text-sm px-8 py-3.5 rounded-2xl shadow-lg transition-all cursor-pointer disabled:opacity-50"
              >
                <Shield className="w-4 h-4 text-sky-400" />
                <span>{loading ? 'Validating & Registering...' : 'Complete Product Registration'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
