import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Search, Filter, QrCode, Download, Eye, Edit3, CheckCircle, XCircle,
  AlertCircle, Shield, Calendar, Phone, Mail, User, Clock, ChevronLeft,
  ChevronRight, ExternalLink, Printer, RefreshCw
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminRegisteredProductsPage() {
  const { token } = useAuth();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [warrantyFilter, setWarrantyFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [targetStatus, setTargetStatus] = useState('APPROVED');
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchRegisteredProducts = async () => {
    setLoading(true);
    try {
      const params = {
        page: currentPage,
        limit: 12,
        search: search.trim() || undefined,
        category: categoryFilter || undefined,
        warrantyStatus: warrantyFilter || undefined,
        registrationStatus: statusFilter || undefined
      };

      const res = await axios.get('/api/registrations', {
        headers: { Authorization: `Bearer ${token}` },
        params
      });

      if (res.data?.success) {
        setProducts(res.data.data);
        setTotalCount(res.data.pagination.total);
        setTotalPages(res.data.pagination.totalPages);
      }
    } catch (err) {
      console.error('Failed to fetch registered products:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegisteredProducts();
  }, [currentPage, categoryFilter, warrantyFilter, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchRegisteredProducts();
  };

  const handleOpenStatusModal = (prod, status) => {
    setSelectedProduct(prod);
    setTargetStatus(status);
    setRejectionReason('');
    setStatusModalOpen(true);
  };

  const handleUpdateStatus = async () => {
    if (!selectedProduct) return;
    setActionLoading(true);
    try {
      await axios.patch(`/api/registrations/${selectedProduct.id}/status`, {
        registrationStatus: targetStatus,
        rejectionReason: targetStatus === 'REJECTED' ? rejectionReason : undefined
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setStatusModalOpen(false);
      fetchRegisteredProducts();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update registration status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDownloadQr = (prod) => {
    if (!prod.qrCodeDataUrl) return;
    const link = document.createElement('a');
    link.href = prod.qrCodeDataUrl;
    link.download = `GS-VISION-QR-${prod.serialNumber}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getWarrantyBadge = (status) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
            Active
          </span>
        );
      case 'EXPIRING_SOON':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
            Expiring Soon
          </span>
        );
      case 'EXPIRED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
            Expired
          </span>
        );
      default:
        return null;
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'APPROVED':
        return (
          <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
            Approved
          </span>
        );
      case 'PENDING':
        return (
          <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-amber-50 text-amber-700 border border-amber-200">
            Pending Review
          </span>
        );
      case 'REJECTED':
        return (
          <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-rose-50 text-rose-700 border border-rose-200">
            Rejected
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B192C]">Registered Products</h1>
          <p className="text-xs text-slate-500 mt-1">
            Master database of customer and admin registered GS Vision products with live warranty tracking.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchRegisteredProducts}
            className="p-2 border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-600 cursor-pointer"
            title="Refresh Table"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer, mobile, SN, product..."
            className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
        </form>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Warranty Status Filter */}
          <select
            value={warrantyFilter}
            onChange={(e) => { setWarrantyFilter(e.target.value); setCurrentPage(1); }}
            className="px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-slate-700 focus:ring-2 focus:ring-sky-500"
          >
            <option value="">All Warranty Status</option>
            <option value="ACTIVE">Active</option>
            <option value="EXPIRING_SOON">Expiring Soon (&le;30d)</option>
            <option value="EXPIRED">Expired</option>
          </select>

          {/* Registration Approval Filter */}
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
            className="px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-slate-700 focus:ring-2 focus:ring-sky-500"
          >
            <option value="">All Registration Status</option>
            <option value="APPROVED">Approved</option>
            <option value="PENDING">Pending Review</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      {/* Products Data Table */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Registration ID</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Product & Model</th>
                <th className="py-3 px-4">Serial Number</th>
                <th className="py-3 px-4">Warranty Expiry</th>
                <th className="py-3 px-4">Warranty</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-400">
                    Loading registered products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-400">
                    No registered products found matching your search.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-[#0B192C]">
                      {p.registrationId}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-800">{p.customerName}</div>
                      <div className="text-[11px] text-slate-400">{p.mobile}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800 max-w-[200px] truncate" title={p.productName}>
                        {p.productName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">{p.modelNumber}</div>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-700 tracking-wider">
                      {p.serialNumber}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-600">
                      {new Date(p.warrantyEndDate).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-3 px-4">
                      {getWarrantyBadge(p.warrantyStatus)}
                    </td>
                    <td className="py-3 px-4">
                      {getStatusBadge(p.registrationStatus)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => { setSelectedProduct(p); setViewModalOpen(true); }}
                          className="p-1.5 text-slate-500 hover:text-sky-600 hover:bg-slate-100 rounded-md cursor-pointer"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleDownloadQr(p)}
                          className="p-1.5 text-slate-500 hover:text-sky-600 hover:bg-slate-100 rounded-md cursor-pointer"
                          title="Download QR"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                        </button>

                        {p.registrationStatus === 'PENDING' && (
                          <>
                            <button
                              onClick={() => handleOpenStatusModal(p, 'APPROVED')}
                              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-md cursor-pointer"
                              title="Approve Registration"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleOpenStatusModal(p, 'REJECTED')}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                              title="Reject Registration"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <div>
            Showing <span className="font-bold">{products.length}</span> of <span className="font-bold">{totalCount}</span> registered products
          </div>
          <div className="flex items-center gap-2">
            <button
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              className="p-1.5 border border-slate-200 rounded-lg hover:bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-bold text-slate-700">
              Page {currentPage} of {totalPages || 1}
            </span>
            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              className="p-1.5 border border-slate-200 rounded-lg hover:bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* View Product Details Modal */}
      {viewModalOpen && selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-6">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-mono font-bold text-sky-600 uppercase tracking-wider block">
                  {selectedProduct.registrationId}
                </span>
                <h3 className="text-lg font-bold text-[#0B192C]">
                  {selectedProduct.productName}
                </h3>
              </div>
              <button
                onClick={() => setViewModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md"
              >
                &times;
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <span className="text-slate-400 font-medium block">Serial Number</span>
                <span className="font-mono font-bold text-slate-800 text-sm">{selectedProduct.serialNumber}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <span className="text-slate-400 font-medium block">Model Number</span>
                <span className="font-mono font-bold text-slate-800">{selectedProduct.modelNumber}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <span className="text-slate-400 font-medium block">Customer</span>
                <span className="font-bold text-slate-800">{selectedProduct.customerName}</span>
                <span className="block text-slate-500">{selectedProduct.mobile} {selectedProduct.email && `• ${selectedProduct.email}`}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <span className="text-slate-400 font-medium block">Warranty Period</span>
                <span className="font-bold text-emerald-800">
                  {new Date(selectedProduct.warrantyStartDate).toLocaleDateString('en-IN')} to {new Date(selectedProduct.warrantyEndDate).toLocaleDateString('en-IN')}
                </span>
                <span className="block">{getWarrantyBadge(selectedProduct.warrantyStatus)}</span>
              </div>
            </div>

            {selectedProduct.qrCodeDataUrl && (
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img
                    src={selectedProduct.qrCodeDataUrl}
                    alt="QR"
                    className="w-16 h-16 bg-white p-1 rounded-lg border border-slate-200"
                  />
                  <div>
                    <span className="font-bold text-xs text-slate-800 block">Encrypted QR Verification URL</span>
                    <a
                      href={selectedProduct.qrVerifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-sky-600 hover:underline flex items-center gap-1 mt-0.5"
                    >
                      <span>Open Live Scan Page</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
                <button
                  onClick={() => handleDownloadQr(selectedProduct)}
                  className="px-3 py-1.5 bg-[#0B192C] text-white rounded-lg text-xs font-bold hover:bg-sky-800 cursor-pointer"
                >
                  Download
                </button>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setViewModalOpen(false)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Approve / Reject Modal */}
      {statusModalOpen && selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              {targetStatus === 'APPROVED' ? 'Approve Product Registration' : 'Reject Product Registration'}
            </h3>
            <p className="text-xs text-slate-500">
              Product: <span className="font-bold text-slate-800">{selectedProduct.productName}</span> (SN: {selectedProduct.serialNumber})
            </p>

            {targetStatus === 'REJECTED' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Reason for Rejection <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows="3"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Serial number does not match GS Vision invoice or barcode is illegible."
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setStatusModalOpen(false)}
                className="px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateStatus}
                disabled={actionLoading || (targetStatus === 'REJECTED' && !rejectionReason.trim())}
                className={`px-4 py-2 text-xs font-bold text-white rounded-lg cursor-pointer ${
                  targetStatus === 'APPROVED' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {actionLoading ? 'Updating...' : `Confirm ${targetStatus}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
