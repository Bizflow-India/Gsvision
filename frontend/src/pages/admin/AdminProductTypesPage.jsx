import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Layers, Package, Plus, Search, Filter, QrCode,
  CheckCircle2, Clock, ShieldCheck, ArrowRight, ExternalLink,
  ChevronRight, ShoppingBag, Eye, RefreshCw
} from 'lucide-react';
import api from '../../services/api';

export default function AdminProductTypesPage() {
  const navigate = useNavigate();
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Quick Create Units Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [createMode, setCreateMode] = useState('single'); // 'single' or 'bulk'
  const [serialNumber, setSerialNumber] = useState('');
  const [bulkSerials, setBulkSerials] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [warrantyMonths, setWarrantyMonths] = useState(12);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState(null);

  useEffect(() => {
    fetchTypesSummary();
  }, []);

  const fetchTypesSummary = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/product-units/types-summary');
      if (res.data?.success) {
        setTypes(res.data.types || []);
      }
    } catch (err) {
      console.error('Failed to fetch product types summary:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreateModal = (product, mode = 'bulk') => {
    setSelectedProduct(product);
    setCreateMode(mode);
    setSerialNumber('');
    setBulkSerials('');
    setBatchNumber(`B-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`);
    setWarrantyMonths(12);
    setActionMessage(null);
    setShowCreateModal(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProduct) return;

    try {
      setActionLoading(true);
      setActionMessage(null);

      if (createMode === 'single') {
        if (!serialNumber.trim()) {
          setActionMessage({ type: 'error', text: 'Serial Number is required.' });
          return;
        }

        const res = await api.post('/admin/product-units', {
          productId: selectedProduct.id,
          serialNumber: serialNumber.trim(),
          batchNumber: batchNumber.trim() || undefined,
          warrantyDurationMonths: parseInt(warrantyMonths, 10) || 12
        });

        if (res.data?.success) {
          setActionMessage({ type: 'success', text: `Unit "${serialNumber}" created successfully!` });
          setTimeout(() => {
            setShowCreateModal(false);
            fetchTypesSummary();
          }, 1000);
        }
      } else {
        const rawList = bulkSerials
          .split(/[\n,]+/)
          .map(s => s.trim())
          .filter(Boolean);

        if (rawList.length === 0) {
          setActionMessage({ type: 'error', text: 'Please enter at least one serial number.' });
          return;
        }

        const res = await api.post('/admin/product-units/bulk', {
          productId: selectedProduct.id,
          serialNumbers: rawList,
          batchNumber: batchNumber.trim() || undefined,
          warrantyDurationMonths: parseInt(warrantyMonths, 10) || 12
        });

        if (res.data?.success) {
          setActionMessage({ type: 'success', text: res.data.message });
          setTimeout(() => {
            setShowCreateModal(false);
            fetchTypesSummary();
          }, 1200);
        }
      }
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to create product units'
      });
    } finally {
      setActionLoading(false);
    }
  };

  const categories = Array.from(new Set(types.map(t => t.categoryName))).filter(Boolean);

  const filteredTypes = types.filter(t => {
    const matchesSearch =
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      (t.modelNumber && t.modelNumber.toLowerCase().includes(search.toLowerCase())) ||
      t.categoryName.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter ? t.categoryName === categoryFilter : true;
    return matchesSearch && matchesCategory;
  });

  const totalCatalogModels = types.length;
  const totalPhysicalUnits = types.reduce((acc, t) => acc + t.totalUnits, 0);
  const totalInStock = types.reduce((acc, t) => acc + t.inStockUnits, 0);
  const totalSold = types.reduce((acc, t) => acc + t.soldUnits, 0);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Layers className="w-7 h-7 text-sky-600" />
            Product Types & Inventory Overview
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Master catalog models with live physical unit counts, stock status, and quick unit generation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchTypesSummary}
            className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-700 shadow-sm flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-sky-600' : ''}`} />
            Refresh
          </button>
          <Link
            to="/admin/product-units"
            className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-colors"
          >
            <QrCode className="w-3.5 h-3.5" />
            Manage All Serials
          </Link>
        </div>
      </div>

      {/* Top Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-medium text-slate-500 block uppercase">Product Models</span>
          <span className="text-2xl font-extrabold text-slate-900 mt-1 block">{totalCatalogModels}</span>
          <span className="text-[11px] text-slate-400 mt-1 block">Active in catalog</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-medium text-slate-500 block uppercase">Total Physical Units</span>
          <span className="text-2xl font-extrabold text-indigo-600 mt-1 block">{totalPhysicalUnits}</span>
          <span className="text-[11px] text-slate-400 mt-1 block">With unique QR codes</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-medium text-slate-500 block uppercase">In Stock (Available)</span>
          <span className="text-2xl font-extrabold text-emerald-600 mt-1 block">{totalInStock}</span>
          <span className="text-[11px] text-emerald-600 font-medium mt-1 block">Ready for sale</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-medium text-slate-500 block uppercase">Sold & Active</span>
          <span className="text-2xl font-extrabold text-sky-600 mt-1 block">{totalSold}</span>
          <span className="text-[11px] text-sky-600 font-medium mt-1 block">Assigned to customers</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by product model, name, or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-sky-500 bg-slate-50/50"
          />
        </div>
        <div className="w-full sm:w-64">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-sky-500 bg-white"
          >
            <option value="">All Categories ({categories.length})</option>
            {categories.map((c, idx) => (
              <option key={idx} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Product Types Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-sky-600" />
            <p className="text-xs">Loading product inventory summary...</p>
          </div>
        ) : filteredTypes.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm font-semibold text-slate-700">No products found</p>
            <p className="text-xs text-slate-400 mt-1">Try clearing filters or search terms.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Product Model</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4 text-center">Total Units</th>
                  <th className="py-3.5 px-4 text-center">In Stock</th>
                  <th className="py-3.5 px-4 text-center">Sold</th>
                  <th className="py-3.5 px-4 text-center">Active Warranty</th>
                  <th className="py-3.5 px-4 text-center">Claims</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredTypes.map((prod) => (
                  <tr key={prod.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                          {prod.mainImage ? (
                            <img src={prod.mainImage} alt={prod.name} className="w-full h-full object-cover" />
                          ) : (
                            <Package className="w-5 h-5 text-slate-400" />
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 hover:text-sky-600 transition-colors">{prod.name}</p>
                          <p className="text-[11px] font-mono text-slate-500">{prod.modelNumber || 'NO-MODEL'}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 font-medium text-[11px]">
                        {prod.categoryName}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span className="font-extrabold text-slate-800 text-sm">{prod.totalUnits}</span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${
                        prod.inStockUnits > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'
                      }`}>
                        {prod.inStockUnits}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${
                        prod.soldUnits > 0 ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-400'
                      }`}>
                        {prod.soldUnits}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                        prod.activeWarrantyUnits > 0 ? 'bg-sky-50 text-sky-700' : 'bg-slate-100 text-slate-400'
                      }`}>
                        {prod.activeWarrantyUnits}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                        prod.claimedUnits > 0 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-400'
                      }`}>
                        {prod.claimedUnits}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenCreateModal(prod, 'bulk')}
                          className="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold transition-colors flex items-center gap-1"
                          title="Generate Serials & QR Codes"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Units</span>
                        </button>
                        <Link
                          to={`/admin/product-units?productId=${prod.id}`}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors flex items-center gap-1"
                          title="View all individual serials"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Serials</span>
                        </Link>
                        {prod.inStockUnits > 0 && (
                          <Link
                            to={`/admin/product-sales?productId=${prod.id}`}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition-colors flex items-center gap-1"
                            title="Assign sale to customer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Sell</span>
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* QUICK ADD UNITS MODAL */}
      {showCreateModal && selectedProduct && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 text-slate-800 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-sky-600" />
                  Generate Physical Units & QR Codes
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Model: <span className="font-semibold text-slate-700">{selectedProduct.name}</span>
                </p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                ✕
              </button>
            </div>

            {actionMessage && (
              <div className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
                actionMessage.type === 'error' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}>
                {actionMessage.text}
              </div>
            )}

            <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setCreateMode('single')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  createMode === 'single' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                Single Serial Unit
              </button>
              <button
                type="button"
                onClick={() => setCreateMode('bulk')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  createMode === 'bulk' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                Bulk Multiple Serials
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-3">
              {createMode === 'single' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Serial Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. GS2026-CAM-001"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-sky-500 font-mono"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Must be strictly unique across the system.</p>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Serial Numbers (One per line or comma-separated) *
                  </label>
                  <textarea
                    rows="4"
                    required
                    placeholder="GS2026-CAM-001&#10;GS2026-CAM-002&#10;GS2026-CAM-003"
                    value={bulkSerials}
                    onChange={(e) => setBulkSerials(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-sky-500 font-mono"
                  ></textarea>
                  <p className="text-[11px] text-slate-400 mt-1">Each serial will receive a unique cryptographic QR code token.</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Batch / Lot No.
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. B-2026-01"
                    value={batchNumber}
                    onChange={(e) => setBatchNumber(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-sky-500 font-mono"
                  />
                </div>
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
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-600">
                Units will be created with status <strong>IN_STOCK</strong> and <strong>NOT_ACTIVATED</strong>. Warranty starts automatically when sold.
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm disabled:opacity-50 flex items-center gap-1.5"
                >
                  {actionLoading ? 'Creating...' : 'Create Units & Box QRs'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
