import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Wrench, Search, Plus, Calendar, User, Shield, CheckCircle2,
  Clock, AlertCircle, RefreshCw, ChevronLeft, ChevronRight, FileText
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminServiceHistoryPage() {
  const { token } = useAuth();

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Add Service Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    serialNumber: '',
    technicianName: '',
    problemDescription: '',
    repairDetails: '',
    partsReplaced: '',
    serviceStatus: 'IN_PROGRESS',
    resolutionDate: '',
    adminNotes: ''
  });
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchServices = async () => {
    setLoading(true);
    try {
      const params = {
        page: currentPage,
        limit: 12,
        search: search.trim() || undefined,
        serviceStatus: statusFilter || undefined
      };

      const res = await axios.get('/api/services', {
        headers: { Authorization: `Bearer ${token}` },
        params
      });

      if (res.data?.success) {
        setServices(res.data.data);
        setTotalCount(res.data.pagination.total);
        setTotalPages(res.data.pagination.totalPages);
      }
    } catch (err) {
      console.error('Failed to load service records:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, [currentPage, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchServices();
  };

  const handleCreateService = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setActionLoading(true);

    try {
      await axios.post('/api/services', formData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setModalOpen(false);
      setFormData({
        serialNumber: '',
        technicianName: '',
        problemDescription: '',
        repairDetails: '',
        partsReplaced: '',
        serviceStatus: 'IN_PROGRESS',
        resolutionDate: '',
        adminNotes: ''
      });
      fetchServices();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to create service record.');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'IN_PROGRESS':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">In Progress</span>;
      case 'REPAIRED':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">Repaired</span>;
      case 'REPLACED':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800">Replaced</span>;
      case 'CLOSED':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-800">Closed</span>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B192C]">Service History</h1>
          <p className="text-xs text-slate-500 mt-1">
            Complete lifecycle maintenance records, hardware part replacements, and technician logs per serial number.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 bg-[#0B192C] hover:bg-sky-800 text-white text-xs font-bold py-2.5 px-4 rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-sky-400" />
            <span>Add Service Record</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search service ID, serial, technician..."
            className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
        </form>

        <div className="flex flex-wrap items-center gap-2">
          {['', 'IN_PROGRESS', 'REPAIRED', 'REPLACED', 'CLOSED'].map((st) => (
            <button
              key={st}
              onClick={() => { setStatusFilter(st); setCurrentPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#0B192C] text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              {st === '' ? 'All Services' : st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Services Table */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Service ID</th>
                <th className="py-3 px-4">Product & Serial</th>
                <th className="py-3 px-4">Problem</th>
                <th className="py-3 px-4">Technician</th>
                <th className="py-3 px-4">Parts Replaced</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Service Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-400">Loading service history...</td>
                </tr>
              ) : services.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-400">No service records found.</td>
                </tr>
              ) : (
                services.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-[#0B192C]">
                      {s.serviceId}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">
                        {s.registeredProduct?.productName || 'GS Vision Unit'}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        SN: <span className="font-bold text-slate-700">{s.serialNumber}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 max-w-[240px]">
                      <div className="font-medium text-slate-800 truncate" title={s.problemDescription}>
                        {s.problemDescription}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate" title={s.repairDetails}>
                        Repair: {s.repairDetails}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-700">
                      {s.technicianName}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {s.partsReplaced || <span className="text-slate-400 italic">None</span>}
                    </td>
                    <td className="py-3 px-4">
                      {getStatusBadge(s.serviceStatus)}
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {new Date(s.serviceDate).toLocaleDateString('en-IN')}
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
            Showing <span className="font-bold">{services.length}</span> of <span className="font-bold">{totalCount}</span> records
          </div>
          <div className="flex items-center gap-2">
            <button
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              className="p-1.5 border border-slate-200 rounded-lg hover:bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-bold text-slate-700">Page {currentPage} of {totalPages || 1}</span>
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

      {/* Add New Service Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateService}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg p-6 space-y-4"
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Add Service / Repair Record</h3>
                <p className="text-xs text-slate-500">
                  Log maintenance, lens repair, sensor calibration, or board replacement for a registered product.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md"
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

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Product Serial Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.serialNumber}
                  onChange={(e) => setFormData(prev => ({ ...prev, serialNumber: e.target.value.toUpperCase().trim() }))}
                  placeholder="e.g. GSV2026B4009871"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold uppercase"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Technician / Engineer Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.technicianName}
                  onChange={(e) => setFormData(prev => ({ ...prev, technicianName: e.target.value }))}
                  placeholder="e.g. Sachin Jadhav (Senior CCTV Tech)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Problem Description <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows="2"
                  required
                  value={formData.problemDescription}
                  onChange={(e) => setFormData(prev => ({ ...prev, problemDescription: e.target.value }))}
                  placeholder="e.g. IR night vision LEDs blinking intermittently"
                  className="w-full p-2.5 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Repair Details <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows="2"
                  required
                  value={formData.repairDetails}
                  onChange={(e) => setFormData(prev => ({ ...prev, repairDetails: e.target.value }))}
                  placeholder="e.g. Replaced IR LED array and tightened waterproof seal"
                  className="w-full p-2.5 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Parts Replaced</label>
                  <input
                    type="text"
                    value={formData.partsReplaced}
                    onChange={(e) => setFormData(prev => ({ ...prev, partsReplaced: e.target.value }))}
                    placeholder="e.g. 4-Array IR LED Board"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Service Status</label>
                  <select
                    value={formData.serviceStatus}
                    onChange={(e) => setFormData(prev => ({ ...prev, serviceStatus: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="REPAIRED">Repaired</option>
                    <option value="REPLACED">Replaced</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-5 py-2 bg-[#0B192C] hover:bg-sky-800 text-white text-xs font-bold rounded-lg cursor-pointer disabled:opacity-50"
              >
                {actionLoading ? 'Saving...' : 'Save Service Record'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
