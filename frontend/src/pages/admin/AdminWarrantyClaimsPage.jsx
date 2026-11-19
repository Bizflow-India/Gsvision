import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  FileWarning, Search, Filter, Eye, CheckCircle, XCircle, Clock,
  Wrench, User, Phone, Mail, FileText, Image as ImageIcon, ExternalLink,
  ChevronLeft, ChevronRight, RefreshCw, MessageSquare
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminWarrantyClaimsPage() {
  const { token } = useAuth();

  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Selected Claim & Workflow Modal
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [claimModalOpen, setClaimModalOpen] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [technicianName, setTechnicianName] = useState('');
  const [repairDetails, setRepairDetails] = useState('');
  const [replacementDetails, setReplacementDetails] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchClaims = async () => {
    setLoading(true);
    try {
      const params = {
        page: currentPage,
        limit: 12,
        search: search.trim() || undefined,
        claimStatus: statusFilter || undefined
      };

      const res = await axios.get('/api/claims', {
        headers: { Authorization: `Bearer ${token}` },
        params
      });

      if (res.data?.success) {
        setClaims(res.data.data);
        setTotalCount(res.data.pagination.total);
        setTotalPages(res.data.pagination.totalPages);
      }
    } catch (err) {
      console.error('Failed to fetch warranty claims:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClaims();
  }, [currentPage, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchClaims();
  };

  const handleOpenClaimModal = async (claim) => {
    setSelectedClaim(claim);
    setNewStatus(claim.claimStatus);
    setTechnicianName(claim.assignedTechnician || '');
    setRepairDetails(claim.repairDetails || '');
    setReplacementDetails(claim.replacementDetails || '');
    setInternalNote('');
    setClaimModalOpen(true);

    // Fetch full details with statusLogs
    try {
      const res = await axios.get(`/api/claims/${claim.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data?.success) {
        setSelectedClaim(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch full claim details:', err);
    }
  };

  const handleUpdateClaim = async (e) => {
    e.preventDefault();
    if (!selectedClaim) return;
    setActionLoading(true);

    try {
      await axios.patch(`/api/claims/${selectedClaim.id}/status`, {
        claimStatus: newStatus,
        assignedTechnician: technicianName.trim() || undefined,
        repairDetails: repairDetails.trim() || undefined,
        replacementDetails: replacementDetails.trim() || undefined,
        note: internalNote.trim() || undefined
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setClaimModalOpen(false);
      fetchClaims();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update claim status.');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'NEW':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800">New</span>;
      case 'UNDER_REVIEW':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">Under Review</span>;
      case 'APPROVED':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">Approved</span>;
      case 'REJECTED':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">Rejected</span>;
      case 'RESOLVED':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800">Resolved</span>;
      case 'CLOSED':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-800">Closed</span>;
      default:
        return null;
    }
  };

  const parsedImages = (imagesJson) => {
    if (!imagesJson) return [];
    try {
      return typeof imagesJson === 'string' ? JSON.parse(imagesJson) : imagesJson;
    } catch (e) {
      return [];
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B192C]">Warranty Claims</h1>
          <p className="text-xs text-slate-500 mt-1">
            Review customer service requests, manage repair workflows, assign technicians, and track resolution.
          </p>
        </div>
        <button
          onClick={fetchClaims}
          className="p-2 border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-600 cursor-pointer"
          title="Refresh Data"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Claim ID, customer, serial, technician..."
            className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
        </form>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {['', 'NEW', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'RESOLVED', 'CLOSED'].map((st) => (
            <button
              key={st}
              onClick={() => { setStatusFilter(st); setCurrentPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#0B192C] text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              {st === '' ? 'All Claims' : st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Claims Data Table */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Claim ID</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Product & Serial</th>
                <th className="py-3 px-4">Issue Category</th>
                <th className="py-3 px-4">Claim Date</th>
                <th className="py-3 px-4">Technician</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-400">Loading warranty claims...</td>
                </tr>
              ) : claims.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-400">No warranty claims found.</td>
                </tr>
              ) : (
                claims.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-[#0B192C]">
                      {c.claimId}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-800">{c.customerName}</div>
                      <div className="text-[11px] text-slate-400">{c.mobile}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800 max-w-[180px] truncate">
                        {c.registeredProduct?.productName || 'GS Vision Unit'}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        SN: {c.serialNumber}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700">
                      {c.issueCategory}
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {new Date(c.createdAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-600">
                      {c.assignedTechnician ? (
                        <span className="font-bold text-slate-800">{c.assignedTechnician}</span>
                      ) : (
                        <span className="text-slate-400 italic">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {getStatusBadge(c.claimStatus)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleOpenClaimModal(c)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#0B192C] hover:bg-sky-800 text-white rounded-lg font-bold text-[11px] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Process</span>
                      </button>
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
            Showing <span className="font-bold">{claims.length}</span> of <span className="font-bold">{totalCount}</span> claims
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

      {/* Claim Detail & Status Workflow Modal */}
      {claimModalOpen && selectedClaim && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleUpdateClaim}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl p-6 space-y-6 max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-sky-600 uppercase">
                    {selectedClaim.claimId}
                  </span>
                  {getStatusBadge(selectedClaim.claimStatus)}
                </div>
                <h3 className="text-lg font-bold text-[#0B192C]">
                  {selectedClaim.issueCategory} – {selectedClaim.serialNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setClaimModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md"
              >
                &times;
              </button>
            </div>

            {/* Customer & Issue Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <span className="text-slate-400 font-medium block">Customer</span>
                <span className="font-bold text-slate-800 block">{selectedClaim.customerName}</span>
                <span className="text-slate-500 block">{selectedClaim.mobile}</span>
                {selectedClaim.email && <span className="text-slate-500 block">{selectedClaim.email}</span>}
              </div>

              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <span className="text-slate-400 font-medium block">Product & Serial</span>
                <span className="font-bold text-slate-800 block">
                  {selectedClaim.registeredProduct?.productName || 'GS Vision CCTV'}
                </span>
                <span className="font-mono font-bold text-slate-700 block">
                  SN: {selectedClaim.serialNumber}
                </span>
                <span className="text-[11px] text-emerald-700 font-bold block">
                  Warranty at Claim: {selectedClaim.warrantyStatusAtClaim}
                </span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <span className="text-slate-400 font-medium block">Preferred Contact</span>
                <span className="font-bold text-slate-800 uppercase block">{selectedClaim.preferredContactMethod}</span>
                <span className="text-[11px] text-slate-500 block">
                  Submitted: {new Date(selectedClaim.createdAt).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Problem Description */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
              <span className="font-bold text-slate-700 block uppercase tracking-wider text-[10px]">
                Problem Description by Customer:
              </span>
              <p className="text-slate-800 leading-relaxed whitespace-pre-wrap">
                {selectedClaim.problemDescription}
              </p>
            </div>

            {/* Uploaded Photos / Invoice */}
            {parsedImages(selectedClaim.productImages).length > 0 && (
              <div className="space-y-2">
                <span className="font-bold text-slate-700 block uppercase tracking-wider text-[10px]">
                  Uploaded Defect Photos:
                </span>
                <div className="flex flex-wrap gap-2">
                  {parsedImages(selectedClaim.productImages).map((imgUrl, i) => (
                    <a
                      key={i}
                      href={imgUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group relative border border-slate-200 rounded-lg overflow-hidden"
                    >
                      <img src={imgUrl} alt={`Defect ${i}`} className="w-20 h-20 object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white">
                        <ExternalLink className="w-4 h-4" />
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Workflow Form */}
            <div className="bg-sky-50/40 border border-sky-100 rounded-xl p-4 space-y-4 text-xs">
              <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                Update Status & Assign Technical Resolution
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Claim Pipeline Status <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-bold text-slate-800"
                  >
                    <option value="NEW">NEW - Newly Submitted</option>
                    <option value="UNDER_REVIEW">UNDER_REVIEW - Inspection in Progress</option>
                    <option value="APPROVED">APPROVED - Claim Accepted</option>
                    <option value="REJECTED">REJECTED - Not Covered Under Warranty</option>
                    <option value="RESOLVED">RESOLVED - Hardware Repaired / Replaced</option>
                    <option value="CLOSED">CLOSED - Ticket Closed with Customer</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Assigned Technician / Engineer
                  </label>
                  <input
                    type="text"
                    value={technicianName}
                    onChange={(e) => setTechnicianName(e.target.value)}
                    placeholder="e.g. Vikas Shinde (CCTV Hardware Desk)"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Repair Information / Resolution Notes
                  </label>
                  <input
                    type="text"
                    value={repairDetails}
                    onChange={(e) => setRepairDetails(e.target.value)}
                    placeholder="e.g. Replaced faulty DC power board & recalibrated lens"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Replacement Details (If unit was replaced)
                  </label>
                  <input
                    type="text"
                    value={replacementDetails}
                    onChange={(e) => setReplacementDetails(e.target.value)}
                    placeholder="e.g. New Replacement Unit SN: GSV2026..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Internal Notes & Audit Log Reason
                </label>
                <textarea
                  rows="2"
                  value={internalNote}
                  onChange={(e) => setInternalNote(e.target.value)}
                  placeholder="Notes for internal tracking or customer communications..."
                  className="w-full p-2.5 border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>

            {/* Status History Logs */}
            {selectedClaim.statusLogs && selectedClaim.statusLogs.length > 0 && (
              <div className="space-y-2 text-xs">
                <span className="font-bold text-slate-600 block uppercase tracking-wider text-[10px]">
                  Claim Audit Trail:
                </span>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {selectedClaim.statusLogs.map((log) => (
                    <div key={log.id} className="p-2 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between text-[11px]">
                      <div>
                        <span className="font-bold text-slate-800">{log.fromStatus} &rarr; {log.toStatus}</span>
                        {log.note && <span className="text-slate-500 ml-2">({log.note})</span>}
                      </div>
                      <span className="text-slate-400">
                        {log.changedBy} • {new Date(log.createdAt).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setClaimModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-5 py-2 bg-[#0B192C] hover:bg-sky-800 text-white text-xs font-bold rounded-lg cursor-pointer disabled:opacity-50"
              >
                {actionLoading ? 'Updating...' : 'Save & Update Claim Status'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
