import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  ShieldCheck, AlertTriangle, Clock, ShieldAlert, CheckCircle2,
  Calendar, User, Phone, ArrowUpRight, History, Edit2, AlertCircle,
  Search, RefreshCw
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminWarrantyManagementPage() {
  const { token } = useAuth();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Extend Warranty Modal State
  const [extendModalOpen, setExtendModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [newStartDate, setNewStartDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Audit Logs Modal
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/warranties/stats', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data?.success) {
        setStats(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch warranty stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleOpenExtendModal = (prod) => {
    setSelectedProduct(prod);
    setNewStartDate(new Date(prod.warrantyStartDate).toISOString().split('T')[0]);
    // Default +6 months extension
    const curEnd = new Date(prod.warrantyEndDate);
    curEnd.setMonth(curEnd.getMonth() + 6);
    setNewEndDate(curEnd.toISOString().split('T')[0]);
    setReason('');
    setErrorMsg('');
    setExtendModalOpen(true);
  };

  const handleSaveWarrantyExtension = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setErrorMsg('Please specify a valid business or technical reason for this warranty adjustment.');
      return;
    }
    setActionLoading(true);
    setErrorMsg('');

    try {
      await axios.patch(`/api/registrations/${selectedProduct.id}/warranty`, {
        newStartDate,
        newEndDate,
        reason: reason.trim()
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setExtendModalOpen(false);
      fetchStats();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to update warranty dates.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenAuditLogs = async (prod) => {
    setSelectedProduct(prod);
    setAuditModalOpen(true);
    setAuditLoading(true);
    try {
      const res = await axios.get(`/api/registrations/${prod.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data?.success) {
        setAuditLogs(res.data.data.warrantyAuditLogs || []);
      }
    } catch (err) {
      console.error('Failed to fetch audit logs:', err);
    } finally {
      setAuditLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B192C]">Warranty Management</h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time warranty lifecycle analytics, expiring hardware monitoring, and audited manual adjustments.
          </p>
        </div>
        <button
          onClick={fetchStats}
          className="p-2 border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-600 self-start sm:self-auto cursor-pointer"
          title="Refresh Data"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200 space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
            Total Registered
          </span>
          <span className="text-2xl font-black text-[#0B192C]">
            {loading ? '...' : stats?.totalRegistered || 0}
          </span>
          <span className="text-[10px] text-slate-500 block">
            Approved: {stats?.approvedCount || 0}
          </span>
        </div>

        <div className="bg-emerald-50/50 p-4 rounded-xl shadow-xs border border-emerald-100 space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 block">
            Active Warranties
          </span>
          <span className="text-2xl font-black text-emerald-800">
            {loading ? '...' : stats?.activeWarranties || 0}
          </span>
          <span className="text-[10px] text-emerald-600 block">
            Eligible for free repair
          </span>
        </div>

        <div className="bg-amber-50/50 p-4 rounded-xl shadow-xs border border-amber-100 space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 block">
            Expiring Soon (&le;30d)
          </span>
          <span className="text-2xl font-black text-amber-800">
            {loading ? '...' : stats?.expiringSoonCount || 0}
          </span>
          <span className="text-[10px] text-amber-600 block">
            Action required
          </span>
        </div>

        <div className="bg-rose-50/50 p-4 rounded-xl shadow-xs border border-rose-100 space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700 block">
            Expired Warranties
          </span>
          <span className="text-2xl font-black text-rose-800">
            {loading ? '...' : stats?.expiredWarranties || 0}
          </span>
          <span className="text-[10px] text-rose-600 block">
            Paid service only
          </span>
        </div>

        <div className="bg-sky-50/50 p-4 rounded-xl shadow-xs border border-sky-100 space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700 block">
            Total Claims
          </span>
          <span className="text-2xl font-black text-sky-800">
            {loading ? '...' : stats?.claims?.total || 0}
          </span>
          <span className="text-[10px] text-sky-600 block">
            New: {stats?.claims?.NEW || 0} • Review: {stats?.claims?.UNDER_REVIEW || 0}
          </span>
        </div>
      </div>

      {/* Expiring Soon Products Alert Table */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden space-y-4">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-amber-50 text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Warranties Expiring Within 30 Days
              </h2>
              <p className="text-xs text-slate-500">
                Products nearing warranty conclusion. Reach out to offer extended AMC protection or verify renewals.
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
            {stats?.expiringSoonProducts?.length || 0} Critical Units
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Serial Number</th>
                <th className="py-3 px-4">Customer Name</th>
                <th className="py-3 px-4">Mobile</th>
                <th className="py-3 px-4">Product Name</th>
                <th className="py-3 px-4">Expiry Date</th>
                <th className="py-3 px-4">Days Left</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-400">Loading expiring warranties...</td>
                </tr>
              ) : !stats?.expiringSoonProducts || stats.expiringSoonProducts.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-emerald-600 font-medium">
                    <CheckCircle2 className="w-5 h-5 inline mr-1 text-emerald-500" />
                    No products expiring within the next 30 days!
                  </td>
                </tr>
              ) : (
                stats.expiringSoonProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-amber-50/30 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">
                      {p.serialNumber}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-800">
                      {p.customerName}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {p.mobile}
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-[200px] truncate" title={p.productName}>
                      {p.productName}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-700">
                      {new Date(p.warrantyEndDate).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-full text-[11px] bg-amber-100 text-amber-800">
                        {p.daysRemaining} days
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => handleOpenExtendModal(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-sky-600 hover:bg-sky-500 text-white rounded-md font-bold text-[11px] cursor-pointer"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Adjust / Extend</span>
                      </button>
                      <button
                        onClick={() => handleOpenAuditLogs(p)}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-bold text-[11px] cursor-pointer"
                        title="View Warranty Audit Trail"
                      >
                        <History className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Warranty Date Adjustment Modal */}
      {extendModalOpen && selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveWarrantyExtension}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg p-6 space-y-4"
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Adjust / Extend Warranty</h3>
                <p className="text-xs text-slate-500">
                  Unit: <span className="font-bold text-slate-800">{selectedProduct.productName}</span> (SN: {selectedProduct.serialNumber})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExtendModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                &times;
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Warranty Start Date</label>
                <input
                  type="date"
                  required
                  value={newStartDate}
                  onChange={(e) => setNewStartDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">New Expiry Date</label>
                <input
                  type="date"
                  required
                  value={newEndDate}
                  onChange={(e) => setNewEndDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-emerald-300 bg-emerald-50/50 rounded-lg text-xs font-bold text-emerald-900"
                />
              </div>
            </div>

            <div className="text-xs space-y-1">
              <label className="block font-bold text-slate-700">
                Reason for Warranty Adjustment <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows="3"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Extended warranty purchased via AMC Contract #2026, or customer replacement goodwill."
                className="w-full p-2.5 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-sky-500"
              />
              <p className="text-[10px] text-slate-400">
                This modification will be permanently logged in the Warranty Audit Trail with your admin identity.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setExtendModalOpen(false)}
                className="px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-lg cursor-pointer disabled:opacity-50"
              >
                {actionLoading ? 'Saving Audit...' : 'Save & Log Adjustment'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Audit Log Modal */}
      {auditModalOpen && selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Warranty Audit Trail</h3>
                <p className="text-xs text-slate-500">
                  Unit: <span className="font-bold">{selectedProduct.productName}</span> (SN: {selectedProduct.serialNumber})
                </p>
              </div>
              <button
                onClick={() => setAuditModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                &times;
              </button>
            </div>

            {auditLoading ? (
              <div className="py-6 text-center text-xs text-slate-400">Loading audit history...</div>
            ) : auditLogs.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No manual warranty adjustments recorded for this product.
              </div>
            ) : (
              <div className="space-y-3">
                {auditLogs.map((log) => (
                  <div key={log.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1.5">
                    <div className="flex items-center justify-between text-slate-500 text-[11px]">
                      <span className="font-bold text-slate-800">By: {log.adminName}</span>
                      <span>{new Date(log.createdAt).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="text-slate-700 font-medium">
                      <span className="text-rose-600 line-through mr-2">
                        {new Date(log.previousEndDate).toLocaleDateString('en-IN')}
                      </span>
                      &rarr;
                      <span className="text-emerald-700 font-bold ml-2">
                        {new Date(log.newEndDate).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 bg-white p-2 rounded-lg border border-slate-100 italic">
                      "{log.reason}"
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setAuditModalOpen(false)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-lg"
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
