import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  ShoppingCart, Package, User, Phone, Mail, MapPin,
  Calendar, FileText, ShieldCheck, Check, AlertCircle,
  QrCode, Printer, ArrowRight, CheckCircle2, RefreshCw
} from 'lucide-react';
import api from '../../services/api';

export default function AdminProductSalesPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const preselectedProductId = searchParams.get('productId') || '';

  const [products, setProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState(preselectedProductId);
  const [availableUnits, setAvailableUnits] = useState([]);
  const [selectedUnitIds, setSelectedUnitIds] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingUnits, setLoadingUnits] = useState(false);

  // Form Fields
  const [customerName, setCustomerName] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerCity, setCustomerCity] = useState('Sangamner');
  const [customerState, setCustomerState] = useState('Maharashtra');
  const [customerPinCode, setCustomerPinCode] = useState('');

  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [invoiceNumber, setInvoiceNumber] = useState(`INV-GS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
  const [sellingPrice, setSellingPrice] = useState('');
  const [warrantyMonths, setWarrantyMonths] = useState(12);
  const [dealerName, setDealerName] = useState('GS Computers & Electronics');

  // Submit states
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [saleSuccessData, setSaleSuccessData] = useState(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    if (selectedProductId) {
      fetchAvailableUnits(selectedProductId);
    } else {
      setAvailableUnits([]);
      setSelectedUnitIds([]);
    }
  }, [selectedProductId]);

  const fetchProducts = async () => {
    try {
      setLoadingProducts(true);
      const res = await api.get('/products?limit=100');
      if (res.data?.success) {
        setProducts(res.data.products || []);
      }
    } catch (err) {
      console.error('Failed to load products:', err);
    } finally {
      setLoadingProducts(false);
    }
  };

  const fetchAvailableUnits = async (prodId) => {
    try {
      setLoadingUnits(true);
      const res = await api.get(`/admin/product-units?productId=${prodId}&inventoryStatus=IN_STOCK&limit=100`);
      if (res.data?.success) {
        const units = res.data.units || [];
        setAvailableUnits(units);
        // By default select none or clear
        setSelectedUnitIds([]);
      }
    } catch (err) {
      console.error('Failed to fetch available units:', err);
    } finally {
      setLoadingUnits(false);
    }
  };

  const handleSelectAll = () => {
    if (selectedUnitIds.length === availableUnits.length) {
      setSelectedUnitIds([]);
    } else {
      setSelectedUnitIds(availableUnits.map(u => u.id));
    }
  };

  const toggleUnitSelection = (id) => {
    if (selectedUnitIds.includes(id)) {
      setSelectedUnitIds(selectedUnitIds.filter(uId => uId !== id));
    } else {
      setSelectedUnitIds([...selectedUnitIds, id]);
    }
  };

  const handleSubmitSale = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (selectedUnitIds.length === 0) {
      setErrorMessage('Please select at least one physical product unit (Serial Number) to sell.');
      return;
    }

    if (!customerName.trim() || !customerMobile.trim()) {
      setErrorMessage('Customer Name and 10-digit Mobile Number are mandatory.');
      return;
    }

    if (!invoiceNumber.trim()) {
      setErrorMessage('Invoice / Bill Number is required.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        unitIds: selectedUnitIds,
        customerName: customerName.trim(),
        customerMobile: customerMobile.trim(),
        customerEmail: customerEmail.trim() || undefined,
        customerAddress: customerAddress.trim() || undefined,
        customerCity: customerCity.trim() || undefined,
        customerState: customerState.trim() || 'Maharashtra',
        customerPinCode: customerPinCode.trim() || undefined,
        purchaseDate,
        invoiceNumber: invoiceNumber.trim(),
        sellingPrice: sellingPrice ? parseFloat(sellingPrice) : undefined,
        warrantyDurationMonths: parseInt(warrantyMonths, 10) || 12,
        dealerName: dealerName.trim()
      };

      const res = await api.post('/admin/product-units/batch-sale', payload);
      if (res.data?.success) {
        setSaleSuccessData({
          message: res.data.message,
          units: res.data.units,
          customerName,
          invoiceNumber,
          purchaseDate
        });
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Failed to complete sales assignment.');
    } finally {
      setSubmitting(false);
    }
  };

  const calculateWarrantyExpiryPreview = () => {
    if (!purchaseDate) return '';
    const d = new Date(purchaseDate);
    d.setMonth(d.getMonth() + parseInt(warrantyMonths, 10));
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const printBatchStickers = (unitsToPrint) => {
    const printWindow = window.open('', '_blank', 'width=900,height=700');
    const stickersHtml = unitsToPrint.map(u => `
      <div style="width: 280px; height: 180px; border: 2px dashed #0f172a; border-radius: 8px; padding: 10px; font-family: Arial, sans-serif; display: flex; flex-direction: column; justify-content: space-between; page-break-inside: avoid; background: #ffffff;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px;">
          <div>
            <div style="font-weight: 900; font-size: 13px; color: #0284c7; letter-spacing: 0.5px;">GS VISION</div>
            <div style="font-size: 9px; color: #64748b; font-weight: bold;">ORIGINAL PRODUCT</div>
          </div>
          <div style="font-size: 8px; font-weight: bold; background: #e0f2fe; color: #0369a1; padding: 2px 6px; border-radius: 4px;">
            ${u.warrantyDurationMonths || 12}M WARRANTY
          </div>
        </div>
        <div style="display: flex; gap: 10px; align-items: center; margin: 4px 0;">
          <img src="${u.qrCodeDataUrl}" style="width: 80px; height: 80px; border-radius: 4px; border: 1px solid #e2e8f0;" />
          <div style="flex: 1; font-size: 10px; line-height: 1.4; color: #1e293b;">
            <div><strong>S/N:</strong> <span style="font-family: monospace; font-size: 11px; font-weight: bold;">${u.serialNumber}</span></div>
            <div><strong>Invoice:</strong> ${u.invoiceNumber || invoiceNumber}</div>
            <div style="font-size: 8px; color: #64748b; margin-top: 2px;">Scan box QR to verify authentic warranty</div>
          </div>
        </div>
        <div style="font-size: 8px; text-align: center; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 2px;">
          GS Computers • Sangamner • Support: +91 83082 09470
        </div>
      </div>
    `).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>GS Vision Box QR Labels - ${invoiceNumber}</title>
          <style>
            @media print {
              body { margin: 10mm; }
              .label-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; }
            }
            .label-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; }
          </style>
        </head>
        <body onload="window.print()">
          <div class="label-grid">
            ${stickersHtml}
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <ShoppingCart className="w-7 h-7 text-emerald-600" />
            Product Sales & Warranty Assignment
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Assign physical stock units to customer sales, issue invoices, and automatically activate authentic warranties.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/admin/sold-products"
            className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-700 shadow-sm flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5" />
            View Sold Products Ledger
          </Link>
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Main Two-Column Workflow Form */}
      <form onSubmit={handleSubmitSale} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Product & Serial Unit Picker (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Package className="w-4 h-4 text-sky-600" />
                Step 1: Select Product Model
              </h2>
              {loadingProducts && <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-400" />}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Catalog Product *
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-sky-500 bg-white"
                required
              >
                <option value="">-- Choose Product to Sell --</option>
                {products.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.modelNumber || 'No Model'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-indigo-600" />
                  Step 2: Choose Physical Units (Serials)
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Available in stock: <strong>{availableUnits.length}</strong> units
                </p>
              </div>

              {availableUnits.length > 0 && (
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="text-xs font-semibold text-sky-600 hover:text-sky-700"
                >
                  {selectedUnitIds.length === availableUnits.length ? 'Deselect All' : 'Select All'}
                </button>
              )}
            </div>

            {loadingUnits ? (
              <div className="p-8 text-center text-slate-400">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-1 text-sky-600" />
                <span className="text-xs">Checking in-stock serials...</span>
              </div>
            ) : !selectedProductId ? (
              <div className="p-8 text-center text-slate-400 border border-dashed border-slate-200 rounded-xl">
                <Package className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-xs text-slate-500 font-medium">Please select a product model above</p>
              </div>
            ) : availableUnits.length === 0 ? (
              <div className="p-8 text-center text-slate-400 border border-dashed border-slate-200 rounded-xl space-y-2">
                <AlertCircle className="w-8 h-8 mx-auto text-amber-500" />
                <p className="text-xs text-slate-700 font-bold">No IN_STOCK units available for this model.</p>
                <p className="text-[11px] text-slate-400">Please generate serial units first in Product Types or Units page.</p>
                <Link
                  to="/admin/product-units"
                  className="inline-block mt-2 px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 font-semibold text-xs"
                >
                  Create Serial Units →
                </Link>
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {availableUnits.map(unit => {
                  const isChecked = selectedUnitIds.includes(unit.id);
                  return (
                    <div
                      key={unit.id}
                      onClick={() => toggleUnitSelection(unit.id)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                        isChecked
                          ? 'bg-sky-50/80 border-sky-400 shadow-xs'
                          : 'bg-slate-50/60 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500 cursor-pointer"
                        />
                        <div>
                          <p className="text-xs font-mono font-bold text-slate-800">{unit.serialNumber}</p>
                          <p className="text-[10px] text-slate-400">
                            Unit ID: <span className="font-mono">{unit.unitId}</span> {unit.batchNumber && `• Batch: ${unit.batchNumber}`}
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        IN_STOCK
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">Units Selected for Sale:</span>
              <span className="font-bold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full border border-sky-200">
                {selectedUnitIds.length} Unit(s)
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Customer & Invoice Details (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Customer Information Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-600" />
              Step 3: Customer Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Customer Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Shinde"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="10-digit mobile"
                  value={customerMobile}
                  onChange={(e) => setCustomerMobile(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address (Optional)
                </label>
                <input
                  type="email"
                  placeholder="customer@example.com"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  City / Town
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sangamner, Nashik, Pune"
                  value={customerCity}
                  onChange={(e) => setCustomerCity(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Delivery / Installation Address
              </label>
              <textarea
                rows="2"
                placeholder="Shop / House No, Street, Landmark..."
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-sky-500"
              ></textarea>
            </div>
          </div>

          {/* Invoice & Purchase Information Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-600" />
              Step 4: Invoice & Purchase Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Purchase Date *
                </label>
                <input
                  type="date"
                  required
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Invoice / Bill Number *
                </label>
                <input
                  type="text"
                  required
                  placeholder="INV-GS-2026-..."
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-sky-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Unit Price (₹)
                </label>
                <input
                  type="number"
                  placeholder="e.g. 2499"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Warranty Duration
                </label>
                <select
                  value={warrantyMonths}
                  onChange={(e) => setWarrantyMonths(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-sky-500 bg-white"
                >
                  <option value="6">6 Months</option>
                  <option value="12">12 Months (1 Year)</option>
                  <option value="24">24 Months (2 Years)</option>
                  <option value="36">36 Months (3 Years)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Authorized Dealer
                </label>
                <input
                  type="text"
                  value={dealerName}
                  onChange={(e) => setDealerName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            {/* Live Warranty Preview Notice */}
            <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Warranty Active From: <strong>{new Date(purchaseDate).toLocaleDateString('en-IN')}</strong> to <strong>{calculateWarrantyExpiryPreview()}</strong>
                </span>
              </div>
              <span className="font-bold text-[11px] bg-emerald-200 text-emerald-800 px-2 py-0.5 rounded-full">
                ACTIVE
              </span>
            </div>
          </div>

          {/* Submit Action Card */}
          <div className="bg-slate-900 p-5 rounded-2xl text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-400">Total Units to Assign:</p>
              <p className="text-lg font-bold text-white">
                {selectedUnitIds.length} Physical CCTV / Hardware Unit(s)
              </p>
            </div>
            <button
              type="submit"
              disabled={submitting || selectedUnitIds.length === 0}
              className="w-full sm:w-auto px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-emerald-500/20 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? 'Recording Sale...' : 'Confirm Sale & Activate Warranty'}
            </button>
          </div>
        </div>
      </form>

      {/* SALE SUCCESS CONFIRMATION MODAL */}
      {saleSuccessData && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 text-slate-900 shadow-2xl border border-slate-100 space-y-5">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <Check className="w-6 h-6 stroke-[3]" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Sale & Warranty Recorded Successfully!</h3>
              <p className="text-xs text-slate-500">
                {saleSuccessData.units.length} unit(s) assigned to <strong>{saleSuccessData.customerName}</strong> under Invoice <strong>{saleSuccessData.invoiceNumber}</strong>.
              </p>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 max-h-48 overflow-y-auto">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Assigned Serials & QRs:</span>
              {saleSuccessData.units.map(u => (
                <div key={u.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0 font-mono">
                  <span className="font-bold text-slate-800">{u.serialNumber}</span>
                  <span className="text-[11px] text-emerald-600 font-sans font-semibold">Warranty Active</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => printBatchStickers(saleSuccessData.units)}
                className="py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" />
                Print Box QR Labels
              </button>
              <Link
                to="/admin/sold-products"
                className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm flex items-center justify-center gap-2"
              >
                <FileText className="w-4 h-4" />
                Sold Products Ledger
              </Link>
            </div>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setSaleSuccessData(null);
                  setSelectedUnitIds([]);
                  if (selectedProductId) fetchAvailableUnits(selectedProductId);
                }}
                className="text-xs text-slate-500 hover:text-slate-800 underline"
              >
                Record Another Sale
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
