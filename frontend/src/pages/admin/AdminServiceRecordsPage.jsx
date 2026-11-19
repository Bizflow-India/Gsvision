import React, { useState, useEffect } from 'react';
import {
  Wrench, Search, Filter, Plus, Calendar, User,
  FileText, CheckCircle2, Clock, DollarSign, X, AlertCircle
} from 'lucide-react';
import api from '../../services/api';

export default function AdminServiceRecordsPage() {
  const [records, setRecords] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  const [form, setForm] = useState({
    claimId: '',
    technicianName: '',
    inspectionDate: new Date().toISOString().split('T')[0],
    faultDetails: '',
    repairDescription: '',
    partsReplaced: '',
    repairCost: '',
    resolutionDetails: '',
    updateClaimStatusTo: 'IN_REPAIR'
  });

  useEffect(() => {
    fetchRecords();
    fetchClaimsForSelect();
  }, [page, search]);

  const fetchClaimsForSelect = async () => {
    try {
      const res = await api.get('/admin/warranty-claims?limit=50');
      if (res.data?.success) {
        setClaims(res.data.claims || []);
      }
    } catch (err) {
      console.error('Failed to fetch claims for select:', err);
    }
  };

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 15,
        search: search.trim() || undefined
      };

      const res = await api.get('/admin/service-records', { params });
      if (res.data?.success) {
        setRecords(res.data.serviceRecords || []);
        setTotalPages(res.data.pagination?.totalPages || 1);
      }
    } catch (err) {
      console.error('Failed to fetch service records:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    if (!form.claimId) return;

    try {
      setSubmitting(true);
      const res = await api.post(`/admin/warranty-claims/${form.claimId}/service-records`, form);
      if (res.data?.success) {
        setMessage({ type: 'success', text: res.data.message });
        setShowAddModal(false);
        setForm({
          claimId: '',
          technicianName: '',
          inspectionDate: new Date().toISOString().split('T')[0],
          faultDetails: '',
          repairDescription: '',
          partsReplaced: '',
          repairCost: '',
          resolutionDetails: '',
          updateClaimStatusTo: 'IN_REPAIR'
        });
        fetchRecords();
      } else {
        setMessage({ type: 'error', text: res.data?.message || 'Failed to save service record' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      {message && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between ${
            message.type === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
          }`}
        >
          <span className="text-sm font-medium">{message.text}</span>
          <button onClick={() => setMessage(null)} className="p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Wrench className="w-6 h-6 text-sky-600" />
            Service & Repair Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Record technician inspections, fault diagnosis, replacement parts, and repair activities under original warranty claims.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          Log Service Activity
        </button>
      </div>

      {/* Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search service ID, claim ID, technician, serial number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
          />
        </div>
      </div>

      {/* Records Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Service ID</th>
                <th className="py-3.5 px-4">Claim & Unit</th>
                <th className="py-3.5 px-4">Technician</th>
                <th className="py-3.5 px-4">Inspection Date</th>
                <th className="py-3.5 px-4">Repair Activity & Parts</th>
                <th className="py-3.5 px-4">Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-400">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-sky-600 mb-2"></div>
                    <p>Loading service records...</p>
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-400">
                    <Wrench className="w-12 h-12 mx-auto text-slate-300 mb-2" />
                    <p className="font-medium text-slate-600">No service records found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Log technician repair activities against warranty claims.
                    </p>
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded text-xs">
                        {r.serviceId}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-xs text-sky-700 font-bold block">
                        {r.claim?.claimId}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        S/N: {r.serialNumber}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 font-medium text-slate-900 text-xs">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        {r.technicianName}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">
                      {r.inspectionDate ? new Date(r.inspectionDate).toLocaleDateString('en-IN') : 'N/A'}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="font-medium text-slate-800 text-xs line-clamp-1">
                        {r.repairDescription}
                      </p>
                      {r.partsReplaced && (
                        <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                          Parts: {r.partsReplaced}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono font-semibold text-slate-900">
                      {r.repairCost ? `₹${parseFloat(r.repairCost).toFixed(2)}` : 'Warranty (₹0)'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD SERVICE MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <Wrench className="w-5 h-5 text-sky-600" />
                Log Service & Repair Activity
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddService} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Select Active Warranty Claim *
                </label>
                <select
                  required
                  value={form.claimId}
                  onChange={(e) => setForm({ ...form, claimId: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                >
                  <option value="">Choose Claim...</option>
                  {claims.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.claimId} - {c.customerName} ({c.serialNumber} - {c.claimStatus})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Technician Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Shinde"
                    value={form.technicianName}
                    onChange={(e) => setForm({ ...form, technicianName: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Inspection Date
                  </label>
                  <input
                    type="date"
                    value={form.inspectionDate}
                    onChange={(e) => setForm({ ...form, inspectionDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Repair Activity Description *
                </label>
                <textarea
                  required
                  rows="3"
                  placeholder="Details of diagnosis, firmware flash, lens adjustment, soldering..."
                  value={form.repairDescription}
                  onChange={(e) => setForm({ ...form, repairDescription: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                ></textarea>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Parts Replaced
                  </label>
                  <input
                    type="text"
                    placeholder="IR LED Board, Power IC..."
                    value={form.partsReplaced}
                    onChange={(e) => setForm({ ...form, partsReplaced: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Update Claim Status To
                  </label>
                  <select
                    value={form.updateClaimStatusTo}
                    onChange={(e) => setForm({ ...form, updateClaimStatusTo: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  >
                    <option value="IN_REPAIR">IN_REPAIR</option>
                    <option value="PARTS_REQUIRED">PARTS_REQUIRED</option>
                    <option value="RESOLVED">RESOLVED</option>
                    <option value="WAITING_FOR_PRODUCT">WAITING_FOR_PRODUCT</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Save Service Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
