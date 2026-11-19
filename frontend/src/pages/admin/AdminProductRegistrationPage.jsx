import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  QrCode, Shield, CheckCircle2, Download, Printer, AlertCircle,
  FileText, Calendar, Building, User, Phone, Mail, MapPin, Hash, Plus, ArrowRight
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminProductRegistrationPage() {
  const { token } = useAuth();

  const [categories, setCategories] = useState([]);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [successData, setSuccessData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    customerName: '',
    mobile: '',
    email: '',
    companyName: '',
    address: '',
    city: 'Sangamner',
    state: 'Maharashtra',
    pinCode: '422605',
    productName: '',
    category: 'Bullet Cameras',
    modelNumber: '',
    serialNumber: '',
    productDescription: '',
    purchaseDate: new Date().toISOString().split('T')[0],
    invoiceNumber: '',
    dealerName: 'GS Computers & Electronics',
    purchaseLocation: 'Sangamner, Maharashtra',
    warrantyDurationMonths: 12,
    customDurationMonths: '',
    warrantyStartDate: new Date().toISOString().split('T')[0],
    warrantyEndDate: '',
    productId: ''
  });

  const [invoiceFile, setInvoiceFile] = useState(null);

  // Fetch categories and products for auto-fill
  useEffect(() => {
    async function loadData() {
      try {
        const [catRes, prodRes] = await Promise.all([
          axios.get('/api/categories'),
          axios.get('/api/products?limit=100')
        ]);
        if (catRes.data?.data) setCategories(catRes.data.data);
        if (prodRes.data?.data) setCatalogProducts(prodRes.data.data);
      } catch (err) {
        console.error('Failed to load initial data:', err);
      }
    }
    loadData();
  }, []);

  // Recalculate Warranty End Date when Start Date or Duration changes
  useEffect(() => {
    if (!formData.warrantyStartDate) return;
    const start = new Date(formData.warrantyStartDate);
    const months = formData.warrantyDurationMonths === 'custom'
      ? parseInt(formData.customDurationMonths || 0, 10)
      : parseInt(formData.warrantyDurationMonths, 10);

    if (months > 0) {
      const end = new Date(start);
      end.setMonth(end.getMonth() + months);
      setFormData(prev => ({
        ...prev,
        warrantyEndDate: end.toISOString().split('T')[0]
      }));
    }
  }, [formData.warrantyStartDate, formData.warrantyDurationMonths, formData.customDurationMonths]);

  // Handle catalog product selection
  const handleProductSelect = (e) => {
    const prodId = e.target.value;
    if (!prodId) {
      setFormData(prev => ({ ...prev, productId: '' }));
      return;
    }
    const selected = catalogProducts.find(p => p.id === prodId);
    if (selected) {
      setFormData(prev => ({
        ...prev,
        productId: selected.id,
        productName: selected.name,
        category: selected.category?.name || prev.category,
        modelNumber: selected.modelNumber,
        productDescription: selected.shortDescription || selected.description || ''
      }));
    }
  };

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
        if (key === 'warrantyDurationMonths' && formData.warrantyDurationMonths === 'custom') {
          payload.append('warrantyDurationMonths', formData.customDurationMonths);
        } else if (formData[key] !== '') {
          payload.append(key, formData[key]);
        }
      });

      if (invoiceFile) {
        payload.append('invoice', invoiceFile);
      }

      const res = await axios.post('/api/registrations/admin', payload, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      if (res.data?.success) {
        setSuccessData(res.data.data);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to register product. Please check your inputs.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadQr = () => {
    if (!successData?.qrCodeDataUrl) return;
    const link = document.createElement('a');
    link.href = successData.qrCodeDataUrl;
    link.download = `GS-VISION-QR-${successData.serialNumber}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintCertificate = () => {
    window.print();
  };

  const resetForm = () => {
    setSuccessData(null);
    setFormData({
      customerName: '',
      mobile: '',
      email: '',
      companyName: '',
      address: '',
      city: 'Sangamner',
      state: 'Maharashtra',
      pinCode: '422605',
      productName: '',
      category: 'Bullet Cameras',
      modelNumber: '',
      serialNumber: '',
      productDescription: '',
      purchaseDate: new Date().toISOString().split('T')[0],
      invoiceNumber: '',
      dealerName: 'GS Computers & Electronics',
      purchaseLocation: 'Sangamner, Maharashtra',
      warrantyDurationMonths: 12,
      customDurationMonths: '',
      warrantyStartDate: new Date().toISOString().split('T')[0],
      warrantyEndDate: '',
      productId: ''
    });
    setInvoiceFile(null);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[#0B192C]">Product Registration</h1>
            <span className="text-xs bg-sky-100 text-sky-800 font-bold px-2.5 py-0.5 rounded-full">
              Admin Console
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Register newly sold security hardware, generate verifiable cryptographic QR codes, and activate official GS Vision warranty.
          </p>
        </div>
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3 text-rose-700 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-500" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Success Modal / Card */}
      {successData ? (
        <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6 sm:p-8 space-y-6 animate-in fade-in">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100 text-emerald-600">
            <CheckCircle2 className="w-8 h-8 shrink-0" />
            <div>
              <h2 className="text-xl font-bold text-slate-900">Product Registered Successfully!</h2>
              <p className="text-xs text-slate-500">
                Official registration record created and encrypted QR code generated.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            {/* QR Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col items-center text-center space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Official Warranty QR Code
              </span>
              <div className="p-3 bg-white rounded-xl shadow-xs border border-slate-200">
                <img
                  src={successData.qrCodeDataUrl}
                  alt={`QR for ${successData.serialNumber}`}
                  className="w-48 h-48 object-contain"
                />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-mono font-bold text-[#0B192C]">
                  SN: {successData.serialNumber}
                </p>
                <p className="text-[10px] text-slate-400">
                  ID: {successData.registrationId}
                </p>
              </div>
              <button
                onClick={handleDownloadQr}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#0B192C] hover:bg-sky-800 text-white text-xs font-bold py-2 px-3 rounded-lg transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-sky-400" />
                <span>Download QR PNG</span>
              </button>
            </div>

            {/* Details Summary */}
            <div className="md:col-span-2 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-400 block font-medium">Customer Name</span>
                  <span className="text-slate-800 font-bold text-sm">{successData.customerName}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-400 block font-medium">Mobile Number</span>
                  <span className="text-slate-800 font-bold text-sm">{successData.mobile}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-400 block font-medium">Product Name</span>
                  <span className="text-slate-800 font-bold">{successData.productName}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-400 block font-medium">Model Number</span>
                  <span className="text-slate-800 font-bold font-mono">{successData.modelNumber}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-400 block font-medium">Warranty Start</span>
                  <span className="text-slate-800 font-bold">
                    {new Date(successData.warrantyStartDate).toLocaleDateString('en-IN')}
                  </span>
                </div>
                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-lg">
                  <span className="text-emerald-700 block font-medium">Warranty Expiry</span>
                  <span className="text-emerald-900 font-black text-sm">
                    {new Date(successData.warrantyEndDate).toLocaleDateString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-sky-50 border border-sky-100 rounded-lg text-xs text-sky-800 space-y-1">
                <span className="font-bold block">Public QR Verification Link:</span>
                <a
                  href={successData.qrVerifyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-600 hover:underline break-all font-mono"
                >
                  {successData.qrVerifyUrl}
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={handlePrintCertificate}
                  className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold py-2.5 px-4 rounded-lg transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Certificate</span>
                </button>

                <button
                  onClick={resetForm}
                  className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold py-2.5 px-4 rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Register Another Product</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 1. Customer Information */}
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <User className="w-4 h-4 text-sky-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                1. Customer Information
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Customer Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  name="customerName"
                  required
                  value={formData.customerName}
                  onChange={handleChange}
                  placeholder="e.g. Ramesh Patil"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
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
                  placeholder="10-digit mobile"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="customer@example.com"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Company / Business Name</label>
                <input
                  type="text"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  placeholder="Optional enterprise name"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">City</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  placeholder="e.g. Sangamner"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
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
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                />
              </div>

              <div className="sm:col-span-2 md:col-span-3">
                <label className="block font-bold text-slate-700 mb-1">Customer Address</label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Shop / House / Street Address"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          {/* 2. Product Information */}
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-sky-600" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                  2. Product Information
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400">Auto-fill from Catalog:</span>
                <select
                  value={formData.productId}
                  onChange={handleProductSelect}
                  className="text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-slate-50 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                >
                  <option value="">-- Select Catalog Product --</option>
                  {catalogProducts.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.modelNumber})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Product Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  name="productName"
                  required
                  value={formData.productName}
                  onChange={handleChange}
                  placeholder="e.g. GS Vision 4MP ColorVu Bullet"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Category <span className="text-rose-500">*</span>
                </label>
                <select
                  name="category"
                  required
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden bg-white"
                >
                  {categories.length > 0 ? (
                    categories.map(c => (
                      <option key={c.id || c.slug} value={c.name}>
                        {c.name}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="Bullet Cameras">Bullet Cameras</option>
                      <option value="Dome Cameras">Dome Cameras</option>
                      <option value="Solar 4G PTZ Cameras">Solar 4G PTZ Cameras</option>
                      <option value="Power Supplies">Power Supplies (SMPS)</option>
                      <option value="PoE Switches">PoE Switches</option>
                      <option value="Junction Boxes">Junction Boxes</option>
                      <option value="Connectors & Cables">Connectors & Cables</option>
                      <option value="Recorders & Racks">Recorders & Racks</option>
                    </>
                  )}
                </select>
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
                  placeholder="e.g. GS-B400-CV"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden font-mono"
                />
              </div>

              <div className="sm:col-span-2 md:col-span-3">
                <div className="p-3 bg-sky-50/50 border border-sky-100 rounded-xl space-y-1">
                  <label className="block font-bold text-[#0B192C] text-xs">
                    Product Serial Number (Unique Hardware Identifier) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="serialNumber"
                    required
                    value={formData.serialNumber}
                    onChange={(e) => setFormData(prev => ({ ...prev, serialNumber: e.target.value.toUpperCase().trim() }))}
                    placeholder="e.g. GSV2026B4009871"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden font-mono text-sm tracking-wider font-bold uppercase bg-white"
                  />
                  <p className="text-[11px] text-slate-500">
                    Must be unique per physical hardware unit. Check the barcode sticker on the camera body or packaging box.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Purchase Information */}
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Calendar className="w-4 h-4 text-sky-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                3. Purchase & Invoice Information
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Purchase Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  name="purchaseDate"
                  required
                  max={new Date().toISOString().split('T')[0]}
                  value={formData.purchaseDate}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Invoice / Bill Number</label>
                <input
                  type="text"
                  name="invoiceNumber"
                  value={formData.invoiceNumber}
                  onChange={handleChange}
                  placeholder="e.g. INV-2026-8812"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Dealer / Distributor Name</label>
                <input
                  type="text"
                  name="dealerName"
                  value={formData.dealerName}
                  onChange={handleChange}
                  placeholder="e.g. GS Computers & Electronics"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Upload Invoice (PDF / Image)</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={(e) => setInvoiceFile(e.target.files[0] || null)}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Purchase Location</label>
                <input
                  type="text"
                  name="purchaseLocation"
                  value={formData.purchaseLocation}
                  onChange={handleChange}
                  placeholder="Sangamner, Maharashtra"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          {/* 4. Warranty Period Calculation */}
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Shield className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                4. Warranty Period & Expiry Calculation
              </h2>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-2">
                  Warranty Duration:
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  {[6, 12, 24, 36].map((months) => (
                    <label
                      key={months}
                      className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                        formData.warrantyDurationMonths === months
                          ? 'bg-sky-50 border-sky-500 text-sky-800 shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <input
                        type="radio"
                        name="warrantyDurationMonths"
                        value={months}
                        checked={formData.warrantyDurationMonths === months}
                        onChange={() => setFormData(prev => ({ ...prev, warrantyDurationMonths: months }))}
                        className="text-sky-600 focus:ring-sky-500"
                      />
                      <span>{months} Months {months === 12 && '(1 Year - Standard)'} {months === 24 && '(2 Years)'}</span>
                    </label>
                  ))}

                  <label
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                      formData.warrantyDurationMonths === 'custom'
                        ? 'bg-sky-50 border-sky-500 text-sky-800 shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <input
                      type="radio"
                      name="warrantyDurationMonths"
                      value="custom"
                      checked={formData.warrantyDurationMonths === 'custom'}
                      onChange={() => setFormData(prev => ({ ...prev, warrantyDurationMonths: 'custom' }))}
                      className="text-sky-600 focus:ring-sky-500"
                    />
                    <span>Custom Months</span>
                  </label>

                  {formData.warrantyDurationMonths === 'custom' && (
                    <input
                      type="number"
                      name="customDurationMonths"
                      min="1"
                      max="120"
                      value={formData.customDurationMonths}
                      onChange={handleChange}
                      placeholder="e.g. 18"
                      className="w-24 px-2.5 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 text-xs font-bold"
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Warranty Start Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="warrantyStartDate"
                    required
                    value={formData.warrantyStartDate}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Warranty Expiry Date (Auto-calculated, Editable) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="warrantyEndDate"
                    required
                    value={formData.warrantyEndDate}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-emerald-300 bg-emerald-50/40 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-bold text-emerald-900"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 bg-[#0B192C] hover:bg-sky-800 text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <QrCode className="w-4 h-4 text-sky-400" />
              <span>{loading ? 'Registering & Generating QR...' : 'Register Product & Generate QR Code'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
