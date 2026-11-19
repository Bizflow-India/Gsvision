import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText, Search, Filter, QrCode, ShieldCheck, Clock,
  ShieldAlert, User, Phone, Calendar, Download, Printer,
  ExternalLink, Eye, Copy, Check, ShoppingBag, AlertTriangle,
  RefreshCw, MapPin
} from 'lucide-react';
import api from '../../services/api';

export default function AdminSoldProductsPage() {
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [warrantyFilter, setWarrantyFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Detail Modal
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [copiedSerial, setCopiedSerial] = useState(null);

  useEffect(() => {
    fetchSoldUnits();
  }, [page, search, warrantyFilter]);

  const fetchSoldUnits = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 15,
        inventoryStatus: 'SOLD',
        search: search.trim() || undefined,
        warrantyStatus: warrantyFilter || undefined
      };

      const res = await api.get('/admin/product-units', { params });
      if (res.data?.success) {
        setUnits(res.data.units || []);
        if (res.data.pagination) {
          setTotalPages(res.data.pagination.totalPages || 1);
          setTotalCount(res.data.pagination.total || 0);
        }
      }
    } catch (err) {
      console.error('Failed to fetch sold units:', err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text, type = 'serial') => {
    navigator.clipboard.writeText(text);
    setCopiedSerial(text);
    setTimeout(() => setCopiedSerial(null), 2000);
  };

  const printSingleSticker = (unit) => {
    const printWindow = window.open('', '_blank', 'width=500,height=600');
    printWindow.document.write(`
      <html>
        <head>
          <title>GS Vision Box QR Sticker - ${unit.serialNumber}</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              display: flex;
              align-items: center;
              justify-content: center;
              height: 100vh;
              margin: 0;
              background-color: #f8fafc;
            }
            .label-card {
              width: 320px;
              border: 2px dashed #0284c7;
              border-radius: 12px;
              padding: 16px;
              background: #ffffff;
              text-align: center;
              box-shadow: 0 4px 6px rgba(0,0,0,0.05);
            }
            .brand {
              font-size: 16px;
              font-weight: 900;
              color: #0284c7;
              letter-spacing: 1px;
            }
            .sub {
              font-size: 10px;
              color: #64748b;
              margin-bottom: 10px;
            }
            .qr-img {
              width: 140px;
              height: 140px;
              margin: 8px auto;
              border: 1px solid #e2e8f0;
              border-radius: 8px;
            }
            .serial {
              font-family: monospace;
              font-size: 13px;
              font-weight: bold;
              color: #0f172a;
              margin-top: 6px;
            }
            .model {
              font-size: 11px;
              color: #334155;
              margin-top: 2px;
            }
            .warranty-tag {
              display: inline-block;
              background: #e0f2fe;
              color: #0369a1;
              font-size: 10px;
              font-weight: bold;
              padding: 3px 8px;
              border-radius: 6px;
              margin-top: 6px;
            }
            .footer-info {
              font-size: 8px;
              color: #94a3b8;
              margin-top: 10px;
              border-top: 1px solid #f1f5f9;
              padding-top: 6px;
            }
          </style>
        </head>
        <body onload="window.print()">
          <div class="label-card">
            <div class="brand">GS VISION</div>
            <div class="sub">GENUINE CCTV & SECURITY HARDWARE</div>
            <img class="qr-img" src="${unit.qrCodeDataUrl}" alt="QR" />
            <div class="serial">S/N: ${unit.serialNumber}</div>
            <div class="model">${unit.product?.name || 'Security Product'}</div>
            <div class="warranty-tag">${unit.warrantyDurationMonths || 12} MONTHS OFFICIAL WARRANTY</div>
            <div class="footer-info">Scan box QR to check warranty • Support: +91 83082 09470</div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const getWarrantyBadge = (unit) => {
    const status = unit.computedWarrantyStatus || unit.warrantyStatus;
    if (status === 'ACTIVE') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <ShieldCheck className="w-3 h-3 text-emerald-600" />
          ACTIVE
        </span>
      );
    }
    if (status === 'CLAIMED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3 h-3 text-amber-600" />
          CLAIMED
        </span>
      );
    }
    if (status === 'EXPIRED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
          <ShieldAlert className="w-3 h-3 text-rose-600" />
          EXPIRED
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600">
        {status}
      </span>
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <FileText className="w-7 h-7 text-indigo-600" />
            Sold Products & Customer Warranty Ledger
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Complete database of all sold physical units, registered customers, invoices, and active warranties.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchSoldUnits}
            className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-700 shadow-sm flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-sky-600' : ''}`} />
            Refresh
          </button>
          <Link
            to="/admin/product-sales"
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            New Customer Sale
          </Link>
        </div>
      </div>

      {/* Top Ledger Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-medium text-slate-500 block uppercase">Total Sold Units</span>
          <span className="text-2xl font-extrabold text-slate-900 mt-1 block">{totalCount}</span>
          <span className="text-[11px] text-slate-400 mt-1 block">Assigned to customers</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-medium text-slate-500 block uppercase">Active Warranties</span>
          <span className="text-2xl font-extrabold text-emerald-600 mt-1 block">
            {units.filter(u => (u.computedWarrantyStatus || u.warrantyStatus) === 'ACTIVE').length}
          </span>
          <span className="text-[11px] text-emerald-600 font-medium mt-1 block">On this page</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-medium text-slate-500 block uppercase">Warranty Claims</span>
          <span className="text-2xl font-extrabold text-amber-600 mt-1 block">
            {units.filter(u => u.warrantyClaim !== null).length}
          </span>
          <span className="text-[11px] text-amber-600 font-medium mt-1 block">Units with claim tickets</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-medium text-slate-500 block uppercase">Expired Warranties</span>
          <span className="text-2xl font-extrabold text-rose-600 mt-1 block">
            {units.filter(u => (u.computedWarrantyStatus || u.warrantyStatus) === 'EXPIRED').length}
          </span>
          <span className="text-[11px] text-rose-600 font-medium mt-1 block">Past expiry date</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search customer name, mobile, serial number, invoice #..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-sky-500 bg-slate-50/50"
          />
        </div>
        <div className="w-full sm:w-56">
          <select
            value={warrantyFilter}
            onChange={(e) => setWarrantyFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-sky-500 bg-white"
          >
            <option value="">All Warranty Statuses</option>
            <option value="ACTIVE">Active Warranty</option>
            <option value="EXPIRED">Expired Warranty</option>
            <option value="CLAIMED">Claimed</option>
          </select>
        </div>
      </div>

      {/* Sold Products Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-sky-600" />
            <p className="text-xs">Loading sold products ledger...</p>
          </div>
        ) : units.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm font-semibold text-slate-700">No sold products recorded</p>
            <p className="text-xs text-slate-400 mt-1">Assign sales using the Product Sales Management page.</p>
            <Link
              to="/admin/product-sales"
              className="inline-block mt-3 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors"
            >
              Record First Sale →
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Serial & Product</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Invoice & Date</th>
                  <th className="py-3.5 px-4">Box QR Code</th>
                  <th className="py-3.5 px-4">Warranty Period</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {units.map((unit) => (
                  <tr key={unit.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Serial & Product */}
                    <td className="py-3.5 px-4">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-900 text-xs">{unit.serialNumber}</span>
                          <button
                            onClick={() => copyToClipboard(unit.serialNumber)}
                            className="text-slate-400 hover:text-slate-600"
                            title="Copy Serial"
                          >
                            {copiedSerial === unit.serialNumber ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                        <p className="font-medium text-slate-700 text-[11px] line-clamp-1 mt-0.5">
                          {unit.product?.name}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          {unit.product?.modelNumber || unit.unitId}
                        </p>
                      </div>
                    </td>

                    {/* Customer */}
                    <td className="py-3.5 px-4">
                      <div>
                        <p className="font-bold text-slate-900 flex items-center gap-1">
                          <User className="w-3 h-3 text-slate-400" />
                          {unit.customerName || 'N/A'}
                        </p>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 font-mono">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {unit.customerMobile || 'N/A'}
                        </p>
                        {unit.customerCity && (
                          <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-2.5 h-2.5 text-slate-400" />
                            {unit.customerCity}
                          </p>
                        )}
                      </div>
                    </td>

                    {/* Invoice & Date */}
                    <td className="py-3.5 px-4">
                      <div>
                        <p className="font-mono font-semibold text-slate-800 text-[11px]">
                          {unit.invoiceNumber || 'Manual Sale'}
                        </p>
                        <p className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {unit.purchaseDate ? new Date(unit.purchaseDate).toLocaleDateString('en-IN') : 'N/A'}
                        </p>
                        {unit.sellingPrice && (
                          <p className="text-[10px] text-emerald-700 font-bold mt-0.5">
                            ₹{unit.sellingPrice.toLocaleString('en-IN')}
                          </p>
                        )}
                      </div>
                    </td>

                    {/* Box QR Code Thumbnail */}
                    <td className="py-3.5 px-4">
                      {unit.qrCodeDataUrl ? (
                        <div className="flex items-center gap-2">
                          <img
                            src={unit.qrCodeDataUrl}
                            alt="Box QR"
                            className="w-10 h-10 border border-slate-200 rounded-lg p-0.5 bg-white shadow-2xs cursor-pointer hover:scale-110 transition-transform"
                            onClick={() => printSingleSticker(unit)}
                            title="Click to Print Sticker"
                          />
                          <a
                            href={unit.qrCodeDataUrl}
                            download={`QR-${unit.serialNumber}.png`}
                            className="p-1 rounded-md text-slate-400 hover:text-sky-600 hover:bg-slate-100"
                            title="Download QR PNG"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[10px]">No QR</span>
                      )}
                    </td>

                    {/* Warranty Period */}
                    <td className="py-3.5 px-4">
                      <div>
                        <p className="text-[11px] font-medium text-slate-800">
                          {unit.warrantyDurationMonths || 12} Months
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Exp: {unit.warrantyEndDate ? new Date(unit.warrantyEndDate).toLocaleDateString('en-IN') : 'N/A'}
                        </p>
                      </div>
                    </td>

                    {/* Warranty & Claim Status */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="space-y-1">
                        <div>{getWarrantyBadge(unit)}</div>
                        {unit.warrantyClaim && (
                          <Link
                            to="/admin/warranty-claims"
                            className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 hover:underline"
                          >
                            Claim: {unit.warrantyClaim.claimStatus}
                          </Link>
                        )}
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => { setSelectedUnit(unit); setShowDetailModal(true); }}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                          title="View Complete Customer Record"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => printSingleSticker(unit)}
                          className="p-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 transition-colors"
                          title="Print Box QR Sticker"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <a
                          href={`/warranty/${unit.qrToken}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors"
                          title="Open Public QR Landing Page"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>Showing {units.length} of {totalCount} sold units</span>
            <div className="flex gap-1">
              <button
                disabled={page <= 1}
                onClick={() => setPage(p => p - 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
              >
                Previous
              </button>
              <span className="px-3 py-1.5 font-semibold text-slate-700">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(p => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* DETAIL MODAL */}
      {showDetailModal && selectedUnit && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 text-slate-900 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  Sold Unit & Customer Information
                </h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  S/N: <strong>{selectedUnit.serialNumber}</strong>
                </p>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Customer Details</span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-slate-400 block text-[10px]">NAME</span>
                    <span className="font-bold text-slate-800">{selectedUnit.customerName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">MOBILE</span>
                    <span className="font-mono font-bold text-slate-800">{selectedUnit.customerMobile}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">EMAIL</span>
                    <span className="text-slate-700">{selectedUnit.customerEmail || 'Not Provided'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">CITY / STATE</span>
                    <span className="text-slate-700">{selectedUnit.customerCity || 'Sangamner'}, {selectedUnit.customerState || 'Maharashtra'}</span>
                  </div>
                </div>
                {selectedUnit.customerAddress && (
                  <div>
                    <span className="text-slate-400 block text-[10px]">ADDRESS</span>
                    <span className="text-slate-700">{selectedUnit.customerAddress}</span>
                  </div>
                )}
              </div>

              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Sale & Invoice</span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-slate-400 block text-[10px]">INVOICE NO.</span>
                    <span className="font-mono font-bold text-slate-800">{selectedUnit.invoiceNumber || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">PURCHASE DATE</span>
                    <span className="text-slate-800">
                      {selectedUnit.purchaseDate ? new Date(selectedUnit.purchaseDate).toLocaleDateString('en-IN') : 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">DEALER</span>
                    <span className="text-slate-700">{selectedUnit.dealerName || 'GS Computers & Electronics'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">SELLING PRICE</span>
                    <span className="font-bold text-emerald-700">₹{selectedUnit.sellingPrice || 'N/A'}</span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Warranty Status</span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-slate-400 block text-[10px]">START DATE</span>
                    <span className="text-slate-800">
                      {selectedUnit.warrantyStartDate ? new Date(selectedUnit.warrantyStartDate).toLocaleDateString('en-IN') : 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">EXPIRY DATE</span>
                    <span className="text-slate-800">
                      {selectedUnit.warrantyEndDate ? new Date(selectedUnit.warrantyEndDate).toLocaleDateString('en-IN') : 'N/A'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => printSingleSticker(selectedUnit)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Sticker
              </button>
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
