import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Package, Plus, Search, Filter, QrCode, CheckCircle2,
  Clock, ShieldAlert, ShoppingBag, Eye, Download, Printer,
  Calendar, Phone, User, Hash, AlertTriangle, Layers, X,
  ExternalLink, Copy, Check
} from 'lucide-react';
import api from '../../services/api';

export default function AdminProductUnitsPage() {
  const [searchParams] = useSearchParams();
  const initialProductId = searchParams.get('productId') || '';

  const [units, setUnits] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [inventoryFilter, setInventoryFilter] = useState('');
  const [warrantyFilter, setWarrantyFilter] = useState('');
  const [productFilter, setProductFilter] = useState(initialProductId);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUnits, setTotalUnits] = useState(0);

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showSaleModal, setShowSaleModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [copiedSerial, setCopiedSerial] = useState(null);

  // Form states
  const [singleForm, setSingleForm] = useState({
    productId: '',
    serialNumber: '',
    batchNumber: '',
    warrantyDurationMonths: 12,
    warrantyPolicy: 'STANDARD_REPLACEMENT',
    sellingPrice: ''
  });

  const [bulkForm, setBulkForm] = useState({
    productId: '',
    serialNumbers: '',
    batchNumber: '',
    warrantyDurationMonths: 12
  });

  const [saleForm, setSaleForm] = useState({
    customerName: '',
    customerMobile: '',
    customerEmail: '',
    customerAddress: '',
    customerCity: 'Sangamner',
    customerPinCode: '422605',
    purchaseDate: new Date().toISOString().split('T')[0],
    invoiceNumber: '',
    sellingPrice: ''
  });

  const [submitting, setSubmitting] = useState(false);
  const [actionMessage, setActionMessage] = useState(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    fetchUnits();
  }, [page, search, inventoryFilter, warrantyFilter, productFilter]);

  const fetchProducts = async () => {
    try {
      const res = await api.get('/products?limit=100');
      if (res.data?.success) {
        setProducts(res.data.products || []);
      }
    } catch (err) {
      console.error('Failed to load products:', err);
    }
  };

  const fetchUnits = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 15,
        search: search.trim() || undefined,
        ...(inventoryFilter && { inventoryStatus: inventoryFilter }),
        ...(warrantyFilter && { warrantyStatus: warrantyFilter }),
        ...(productFilter && { productId: productFilter })
      };

      const res = await api.get('/admin/product-units', { params });
      if (res.data?.success) {
        setUnits(res.data.units || []);
        setTotalPages(res.data.pagination?.totalPages || 1);
        setTotalUnits(res.data.pagination?.total || 0);
      }
    } catch (err) {
      console.error('Failed to fetch units:', err);
      setActionMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to load product units'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCopySerial = (serial) => {
    navigator.clipboard.writeText(serial);
    setCopiedSerial(serial);
    setTimeout(() => setCopiedSerial(null), 2000);
  };

  const handleCreateSingle = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await api.post('/admin/product-units', singleForm);
      if (res.data?.success) {
        setActionMessage({ type: 'success', text: res.data.message });
        setShowCreateModal(false);
        setSingleForm({
          productId: '',
          serialNumber: '',
          batchNumber: '',
          warrantyDurationMonths: 12,
          warrantyPolicy: 'STANDARD_REPLACEMENT',
          sellingPrice: ''
        });
        fetchUnits();
      } else {
        setActionMessage({ type: 'error', text: res.data?.message || 'Failed to create unit' });
      }
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err.response?.data?.message || err.message
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateBulk = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await api.post('/admin/product-units/bulk', bulkForm);
      if (res.data?.success) {
        setActionMessage({ type: 'success', text: res.data.message });
        setShowBulkModal(false);
        setBulkForm({
          productId: '',
          serialNumbers: '',
          batchNumber: '',
          warrantyDurationMonths: 12
        });
        fetchUnits();
      } else {
        setActionMessage({ type: 'error', text: res.data?.message || 'Failed to create batch' });
      }
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err.response?.data?.message || err.message
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkSold = async (e) => {
    e.preventDefault();
    if (!selectedUnit) return;

    try {
      setSubmitting(true);
      const res = await api.put(`/admin/product-units/${selectedUnit.id}/sell`, saleForm);
      if (res.data?.success) {
        setActionMessage({ type: 'success', text: res.data.message });
        setShowSaleModal(false);
        setSelectedUnit(null);
        fetchUnits();
      } else {
        setActionMessage({ type: 'error', text: res.data?.message || 'Failed to record sale' });
      }
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err.response?.data?.message || err.message
      });
    } finally {
      setSubmitting(false);
    }
  };

  const printSticker = (unit) => {
    const printWindow = window.open('', '_blank', 'width=500,height=600');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Sticker - ${unit.serialNumber}</title>
          <style>
            @page { size: 2.5in 2in; margin: 0; }
            body {
              font-family: Arial, sans-serif;
              margin: 0;
              padding: 6px;
              width: 2.4in;
              height: 1.9in;
              box-sizing: border-box;
              text-align: center;
              border: 1px dashed #666;
            }
            .header { font-size: 11px; font-weight: bold; color: #0B192C; margin-bottom: 2px; }
            .sub { font-size: 8px; color: #555; margin-bottom: 4px; }
            .qr { width: 85px; height: 85px; margin: 0 auto; display: block; }
            .serial { font-family: monospace; font-size: 9px; font-weight: bold; margin-top: 3px; }
            .meta { font-size: 7.5px; color: #333; margin-top: 2px; }
          </style>
        </head>
        <body>
          <div class="header">GS VISION SECURITY</div>
          <div class="sub">${unit.product?.name?.substring(0, 32) || 'CCTV Security Camera'}</div>
          <img class="qr" src="${unit.qrCodeDataUrl}" alt="QR" />
          <div class="serial">S/N: ${unit.serialNumber}</div>
          <div class="meta">Model: ${unit.product?.modelNumber || 'N/A'} | Warranty: ${unit.warrantyDurationMonths}M</div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 400);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Alert message */}
      {actionMessage && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between shadow-xs ${
            actionMessage.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <span className="text-sm font-medium">{actionMessage.text}</span>
          <button onClick={() => setActionMessage(null)} className="p-1 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Package className="w-6 h-6 text-sky-600" />
            Product Units & Serials Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage physical stock units, individual serial numbers, and 2.5" x 2" Box QR code labels.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowBulkModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors shadow-xs"
          >
            <Layers className="w-4 h-4 text-slate-500" />
            Bulk Serials
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Add Physical Unit
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search serial, customer, model..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
            />
          </div>

          <select
            value={productFilter}
            onChange={(e) => { setProductFilter(e.target.value); setPage(1); }}
            className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-700"
          >
            <option value="">All Product Models</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.modelNumber})
              </option>
            ))}
          </select>

          <select
            value={inventoryFilter}
            onChange={(e) => { setInventoryFilter(e.target.value); setPage(1); }}
            className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-700"
          >
            <option value="">All Inventory Statuses</option>
            <option value="IN_STOCK">IN STOCK</option>
            <option value="SOLD">SOLD / DISPATCHED</option>
            <option value="RESERVED">RESERVED</option>
            <option value="RETURNED">RETURNED</option>
          </select>

          <select
            value={warrantyFilter}
            onChange={(e) => { setWarrantyFilter(e.target.value); setPage(1); }}
            className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-slate-700"
          >
            <option value="">All Warranty Statuses</option>
            <option value="NOT_ACTIVATED">NOT ACTIVATED</option>
            <option value="ACTIVE">ACTIVE WARRANTY</option>
            <option value="EXPIRING_SOON">EXPIRING SOON</option>
            <option value="EXPIRED">EXPIRED</option>
            <option value="CLAIMED">CLAIMED</option>
          </select>
        </div>
      </div>

      {/* Units Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Unit / Serial Number</th>
                <th className="py-3.5 px-4">Product Model</th>
                <th className="py-3.5 px-4">Inventory</th>
                <th className="py-3.5 px-4">Warranty</th>
                <th className="py-3.5 px-4">Sale / Customer</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-400">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-sky-600 mb-2"></div>
                    <p>Loading inventory units...</p>
                  </td>
                </tr>
              ) : units.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-400">
                    <Package className="w-12 h-12 mx-auto text-slate-300 mb-2" />
                    <p className="font-medium text-slate-600">No physical product units found</p>
                    <p className="text-xs text-slate-400 mt-1">Create units to generate box QR codes.</p>
                  </td>
                </tr>
              ) : (
                units.map((unit) => (
                  <tr key={unit.id} className="hover:bg-slate-50/60 transition-colors">
                    {/* Unit ID & Serial Number */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md text-xs">
                          {unit.serialNumber}
                        </span>
                        <button
                          onClick={() => handleCopySerial(unit.serialNumber)}
                          title="Copy Serial Number"
                          className="text-slate-400 hover:text-slate-600"
                        >
                          {copiedSerial === unit.serialNumber ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono block mt-0.5">
                        {unit.unitId}
                      </span>
                    </td>

                    {/* Product Model */}
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900 line-clamp-1">
                        {unit.product?.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        Model: <span className="font-mono">{unit.product?.modelNumber}</span>
                      </p>
                    </td>

                    {/* Inventory Status */}
                    <td className="py-3.5 px-4">
                      {unit.inventoryStatus === 'IN_STOCK' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                          <Package className="w-3 h-3" />
                          IN STOCK
                        </span>
                      ) : unit.inventoryStatus === 'SOLD' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          SOLD
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                          {unit.inventoryStatus}
                        </span>
                      )}
                    </td>

                    {/* Warranty Status */}
                    <td className="py-3.5 px-4">
                      {unit.computedWarrantyStatus === 'ACTIVE' || unit.warrantyStatus === 'ACTIVE' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          ACTIVE
                        </span>
                      ) : unit.computedWarrantyStatus === 'CLAIMED' || unit.warrantyStatus === 'CLAIMED' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                          <ShieldAlert className="w-3 h-3" />
                          CLAIMED ({unit.warrantyClaim?.claimId || '1 Claim'})
                        </span>
                      ) : unit.computedWarrantyStatus === 'EXPIRED' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                          <Clock className="w-3 h-3" />
                          EXPIRED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                          NOT ACTIVATED
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400 block mt-0.5">
                        {unit.warrantyDurationMonths} Months Policy
                      </span>
                    </td>

                    {/* Customer / Sale Info */}
                    <td className="py-3.5 px-4">
                      {unit.customerName ? (
                        <div>
                          <p className="font-medium text-slate-800 text-xs flex items-center gap-1">
                            <User className="w-3 h-3 text-slate-400" />
                            {unit.customerName}
                          </p>
                          <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3 text-slate-400" />
                            {unit.customerMobile}
                          </p>
                          {unit.purchaseDate && (
                            <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              {new Date(unit.purchaseDate).toLocaleDateString('en-IN')}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Unassigned (In Warehouse)</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right space-x-1.5">
                      <button
                        onClick={() => { setSelectedUnit(unit); setShowQrModal(true); }}
                        title="View Box QR Label"
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors"
                      >
                        <QrCode className="w-4 h-4 text-sky-600" />
                      </button>

                      <button
                        onClick={() => printSticker(unit)}
                        title="Print 2.5 x 2 Sticker"
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors"
                      >
                        <Printer className="w-4 h-4 text-slate-600" />
                      </button>

                      {unit.inventoryStatus === 'IN_STOCK' && (
                        <button
                          onClick={() => {
                            setSelectedUnit(unit);
                            setSaleForm({
                              ...saleForm,
                              sellingPrice: unit.sellingPrice || ''
                            });
                            setShowSaleModal(true);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors"
                        >
                          <ShoppingBag className="w-3 h-3" />
                          Mark Sold
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing {units.length} of {totalUnits} physical units
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-50 hover:bg-slate-50"
            >
              Previous
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage(p => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-50 hover:bg-slate-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* CREATE SINGLE UNIT MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-sky-600" />
                Add Physical Product Unit
              </h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSingle} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Product Model *
                </label>
                <select
                  required
                  value={singleForm.productId}
                  onChange={(e) => setSingleForm({ ...singleForm, productId: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                >
                  <option value="">Select Catalog Product...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.modelNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Unique Serial Number (Barcode) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. GS202600123"
                  value={singleForm.serialNumber}
                  onChange={(e) => setSingleForm({ ...singleForm, serialNumber: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 uppercase"
                />
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Must be unique across all units. Printed on camera box.
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Batch / Lot Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. LOT-2026-A"
                    value={singleForm.batchNumber}
                    onChange={(e) => setSingleForm({ ...singleForm, batchNumber: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Warranty Duration
                  </label>
                  <select
                    value={singleForm.warrantyDurationMonths}
                    onChange={(e) => setSingleForm({ ...singleForm, warrantyDurationMonths: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  >
                    <option value="6">6 Months</option>
                    <option value="12">12 Months (1 Year)</option>
                    <option value="18">18 Months (1.5 Years)</option>
                    <option value="24">24 Months (2 Years)</option>
                    <option value="36">36 Months (3 Years)</option>
                  </select>
                </div>
              </div>

              <div className="p-3 bg-sky-50/60 rounded-xl border border-sky-100 flex items-start gap-2.5">
                <QrCode className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <p className="text-xs text-sky-900 leading-relaxed">
                  A 24-byte cryptographic QR code will be generated pointing to <strong>/warranty/:token</strong>.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50"
                >
                  {submitting ? 'Generating Unit...' : 'Create Unit & QR'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BULK SERIALS MODAL */}
      {showBulkModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-5 h-5 text-sky-600" />
                Bulk Add Physical Units
              </h3>
              <button onClick={() => setShowBulkModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateBulk} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Product Model *
                </label>
                <select
                  required
                  value={bulkForm.productId}
                  onChange={(e) => setBulkForm({ ...bulkForm, productId: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                >
                  <option value="">Select Catalog Product...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.modelNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Serial Numbers (Comma or Newline Separated) *
                </label>
                <textarea
                  required
                  rows="5"
                  placeholder="GS202600101&#10;GS202600102&#10;GS202600103"
                  value={bulkForm.serialNumbers}
                  onChange={(e) => setBulkForm({ ...bulkForm, serialNumbers: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                ></textarea>
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Paste scanned barcodes or enter serial numbers.
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Batch Number
                  </label>
                  <input
                    type="text"
                    placeholder="BATCH-NOV-2026"
                    value={bulkForm.batchNumber}
                    onChange={(e) => setBulkForm({ ...bulkForm, batchNumber: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Warranty Duration
                  </label>
                  <select
                    value={bulkForm.warrantyDurationMonths}
                    onChange={(e) => setBulkForm({ ...bulkForm, warrantyDurationMonths: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  >
                    <option value="12">12 Months (1 Year)</option>
                    <option value="24">24 Months (2 Years)</option>
                    <option value="36">36 Months (3 Years)</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowBulkModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50"
                >
                  {submitting ? 'Creating Batch...' : 'Generate Batch Serials'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD SALE / ACTIVATE MODAL */}
      {showSaleModal && selectedUnit && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-emerald-600" />
                  Record Sale & Activate Warranty
                </h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  Unit S/N: {selectedUnit.serialNumber} ({selectedUnit.product?.modelNumber})
                </p>
              </div>
              <button onClick={() => setShowSaleModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleMarkSold} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Customer Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Patil"
                    value={saleForm.customerName}
                    onChange={(e) => setSaleForm({ ...saleForm, customerName: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="98XXXXXXXX"
                    value={saleForm.customerMobile}
                    onChange={(e) => setSaleForm({ ...saleForm, customerMobile: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="customer@example.com"
                    value={saleForm.customerEmail}
                    onChange={(e) => setSaleForm({ ...saleForm, customerEmail: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Purchase Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={saleForm.purchaseDate}
                    onChange={(e) => setSaleForm({ ...saleForm, purchaseDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Invoice / Bill Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. INV-2026-0891"
                    value={saleForm.invoiceNumber}
                    onChange={(e) => setSaleForm({ ...saleForm, invoiceNumber: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Selling Price (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="2999.00"
                    value={saleForm.sellingPrice}
                    onChange={(e) => setSaleForm({ ...saleForm, sellingPrice: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <p className="text-xs text-emerald-900 leading-relaxed">
                  Warranty will activate starting from <strong>{saleForm.purchaseDate}</strong> for{' '}
                  <strong>{selectedUnit.warrantyDurationMonths} months</strong>.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowSaleModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
                >
                  {submitting ? 'Recording Sale...' : 'Confirm Sale & Activate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR LABEL MODAL */}
      {showQrModal && selectedUnit && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-slate-100 p-6 space-y-4 text-center">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Box QR Sticker Preview
              </span>
              <button onClick={() => setShowQrModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Printable 2.5" x 2" Box Sticker Look */}
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 bg-slate-50 space-y-2">
              <div className="font-bold text-xs text-[#0B192C] tracking-wide">
                GS VISION SECURITY
              </div>
              <p className="text-[11px] text-slate-600 line-clamp-1 font-medium">
                {selectedUnit.product?.name}
              </p>
              <img
                src={selectedUnit.qrCodeDataUrl}
                alt="Box QR"
                className="w-36 h-36 mx-auto bg-white p-2 rounded-lg border border-slate-200 shadow-2xs"
              />
              <div className="font-mono text-xs font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200 inline-block">
                S/N: {selectedUnit.serialNumber}
              </div>
              <div className="text-[10px] text-slate-500">
                Model: {selectedUnit.product?.modelNumber} | {selectedUnit.warrantyDurationMonths}M Warranty
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                onClick={() => printSticker(selectedUnit)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 shadow-xs"
              >
                <Printer className="w-4 h-4" />
                Print Sticker
              </button>
              <a
                href={selectedUnit.qrCodeDataUrl}
                download={`GS-QR-${selectedUnit.serialNumber}.png`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 shadow-xs"
              >
                <Download className="w-4 h-4" />
                Download PNG
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
