import React, { useEffect, useState } from 'react';
import { adminApi, publicApi, qrInventoryApi } from '../../services/api';
import { WarrantyClaim, Lot, ProductQrCode } from '../../types';
import { StatusBadge } from '../../components/common/Badge';
import {
  ShieldCheck,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  Wrench,
  AlertCircle,
  FileSpreadsheet,
  X,
  MessageSquare,
  PlusCircle,
  QrCode
} from 'lucide-react';

interface AdminClaimsPageProps {
  embedded?: boolean;
}

export const AdminClaimsPage: React.FC<AdminClaimsPageProps> = ({ embedded = false }) => {
  const [claims, setClaims] = useState<WarrantyClaim[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  // Selected claim for status update / review
  const [selectedClaim, setSelectedClaim] = useState<WarrantyClaim | null>(null);
  const [newStatus, setNewStatus] = useState('');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [updating, setUpdating] = useState(false);

  // File new claim modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [claimMode, setClaimMode] = useState<'qr' | 'lot'>('qr');
  const [scannedQrInput, setScannedQrInput] = useState('');
  const [resolvedProductQr, setResolvedProductQr] = useState<ProductQrCode | null>(null);
  const [resolvingQr, setResolvingQr] = useState(false);
  const [lots, setLots] = useState<Lot[]>([]);
  const [loadingLots, setLoadingLots] = useState(false);
  const [submittingCreate, setSubmittingCreate] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createFormData, setCreateFormData] = useState({
    lotId: '',
    qrId: '',
    qrToken: '',
    claimedQuantity: 1,
    defectCategory: 'SENSOR_FAILURE',
    issueDescription: '',
    contactPerson: '',
    contactPhone: '',
    contactEmail: '',
  });

  useEffect(() => {
    fetchClaims();
  }, [statusFilter]);

  const fetchClaims = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getClaims(statusFilter, undefined, search);
      if (res.data.success) {
        setClaims(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load claims', err);
    } finally {
      setLoading(false);
    }
  };

  const handleResolveQr = async (codeToResolve: string) => {
    const raw = codeToResolve.trim();
    if (!raw) return;
    let clean = raw;
    if (clean.includes('/scan/')) {
      clean = clean.split('/scan/').pop()?.split('?')[0] || clean;
    }

    setResolvingQr(true);
    setCreateError(null);

    try {
      // First try by ID, then by Token
      let qrRes = await qrInventoryApi.getQrById(clean).catch(() => null);
      if (!qrRes?.data?.success) {
        qrRes = await qrInventoryApi.getQrByToken(clean).catch(() => null);
      }

      if (qrRes?.data?.success && qrRes.data.data) {
        const qr = qrRes.data.data;
        if (qr.status === 'UNALLOCATED' && (!qr.allocatedQuantity || qr.allocatedQuantity === 0)) {
          setCreateError(`This QR code (${qr.qrId}) is UNALLOCATED. Warranty has not started yet. Only allocated products can have claims.`);
          setResolvedProductQr(null);
          return;
        }

        setResolvedProductQr(qr);
        setCreateFormData((prev) => ({
          ...prev,
          lotId: qr.lotId || '',
          qrId: qr.qrId,
          qrToken: qr.qrToken,
          claimedQuantity: 1,
        }));
      } else {
        // Fallback: resolve Lot-specific QR token / Lot Number generated during allocation
        const lotRes = await publicApi.getPublicLot(clean).catch(() => null);
        if (lotRes?.data?.success && lotRes.data.data && lotRes.data.data.warrantyStatus !== 'NOT_STARTED') {
          const lotInfo = lotRes.data.data;
          setResolvedProductQr({
            qrId: lotInfo.lotNumber,
            qrToken: clean,
            productId: lotInfo.productId,
            productName: lotInfo.productName,
            productModel: lotInfo.productModel,
            qrCodeDataUrl: '',
            status: 'ALLOCATED',
            dealerName: lotInfo.dealerName,
            lotNumber: lotInfo.lotNumber,
            warrantyExpiryDate: lotInfo.warrantyExpiryDate || undefined,
            warrantyStatus: lotInfo.warrantyStatus as any,
            createdAt: '',
          });
          setCreateFormData((prev) => ({
            ...prev,
            lotId: '',
            qrId: lotInfo.lotNumber,
            qrToken: clean,
            claimedQuantity: 1,
          }));
        } else {
          setCreateError(`No allocated product or lot found with QR ID / Token: "${clean}"`);
          setResolvedProductQr(null);
        }
      }
    } catch (err: any) {
      setCreateError(err.response?.data?.message || 'Error resolving QR code.');
      setResolvedProductQr(null);
    } finally {
      setResolvingQr(false);
    }
  };

  const handleOpenCreateModal = async () => {
    setIsCreateModalOpen(true);
    setCreateError(null);
    setScannedQrInput('');
    setResolvedProductQr(null);
    setLoadingLots(true);
    try {
      const res = await adminApi.getLots();
      if (res.data.success) {
        setLots(res.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load lots for claim creation', err);
    } finally {
      setLoadingLots(false);
    }
  };

  const handleCreateClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (claimMode === 'qr' && !resolvedProductQr) {
      setCreateError('Please enter and verify a valid allocated Product QR code.');
      return;
    }
    if (claimMode === 'lot' && !createFormData.lotId) {
      setCreateError('Please select a valid product lot.');
      return;
    }

    setSubmittingCreate(true);
    setCreateError(null);
    try {
      await adminApi.createClaim(createFormData);
      setIsCreateModalOpen(false);
      setCreateFormData({
        lotId: '',
        qrId: '',
        qrToken: '',
        claimedQuantity: 1,
        defectCategory: 'SENSOR_FAILURE',
        issueDescription: '',
        contactPerson: '',
        contactPhone: '',
        contactEmail: '',
      });
      fetchClaims();
    } catch (err: any) {
      setCreateError(err.response?.data?.message || err.message || 'Failed to file warranty claim');
    } finally {
      setSubmittingCreate(false);
    }
  };

  const handleOpenAction = (claim: WarrantyClaim) => {
    setSelectedClaim(claim);
    setNewStatus(claim.status);
    setAdminRemarks(claim.adminRemarks || '');
    setRejectionReason(claim.rejectionReason || '');
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClaim) return;
    setUpdating(true);

    try {
      await adminApi.updateClaimStatus(selectedClaim.claimId, {
        status: newStatus,
        adminRemarks,
        rejectionReason: newStatus === 'REJECTED' ? rejectionReason : undefined,
      });
      setSelectedClaim(null);
      fetchClaims();
    } catch (err: any) {
      alert('Failed to update claim status: ' + err.message);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className={embedded ? 'space-y-4' : 'p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full'}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        {!embedded ? (
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-blue-600" />
              Warranty Claim Pipeline
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Review dealer defect reports, record new claims, manage inspection workflows, and track resolutions
            </p>
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            Review dealer defect reports, file new warranty claims, and track inspection resolutions
          </p>
        )}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => adminApi.exportClaimsCsv()}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export Claims CSV
          </button>
          <button
            onClick={handleOpenCreateModal}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm shadow-blue-500/20 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" /> File Warranty Claim
          </button>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchClaims();
          }}
          className="flex-1 flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search by claim number, lot number, dealer, product..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            <option value="ALL">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="APPROVED">Approved</option>
            <option value="IN_REPAIR">In Repair</option>
            <option value="RESOLVED">Resolved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      {/* Claims Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-4">Claim ID</th>
                <th className="py-3.5 px-4">Lot & Product</th>
                <th className="py-3.5 px-4">Dealer</th>
                <th className="py-3.5 px-4 text-center">Claimed Qty</th>
                <th className="py-3.5 px-4">Defect Category</th>
                <th className="py-3.5 px-4">Issue Summary</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400 text-xs">
                    Loading claims pipeline...
                  </td>
                </tr>
              ) : claims.length > 0 ? (
                claims.map((claim) => (
                  <tr key={claim.claimId} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{claim.claimNumber}</td>
                    <td className="py-3.5 px-4">
                      {claim.qrId && (
                        <div className="font-mono text-purple-700 font-bold text-[11px] flex items-center gap-1">
                          <QrCode className="w-3 h-3 text-purple-600 shrink-0" /> {claim.qrId}
                        </div>
                      )}
                      <div className="font-mono text-blue-700 font-bold">{claim.lotNumber}</div>
                      <div className="text-slate-700 font-medium">{claim.productName}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-800 font-medium max-w-[140px] truncate">
                      {claim.dealerName}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-black text-rose-600">
                      {claim.claimedQuantity} Units
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="bg-slate-100 px-2 py-0.5 rounded text-[11px] font-semibold text-slate-700">
                        {claim.defectCategory}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-[200px] truncate">
                      {claim.issueDescription}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={claim.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleOpenAction(claim)}
                        className="px-3 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-bold"
                      >
                        Review / Action
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400 text-xs">
                    No warranty claims found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review / Status Update Modal */}
      {selectedClaim && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative my-8">
            <button
              onClick={() => setSelectedClaim(null)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b border-slate-100 pb-3 mb-4">
              <span className="font-mono text-xs font-bold text-blue-600">{selectedClaim.claimNumber}</span>
              <h3 className="text-lg font-black text-slate-900">Warranty Claim Review</h3>
              <p className="text-xs text-slate-500">
                Dealer: {selectedClaim.dealerName} • Lot: {selectedClaim.lotNumber}
              </p>
            </div>

            {/* Claim Details Snapshot */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2 mb-4">
              <div className="flex justify-between">
                <span className="text-slate-500">Product:</span>
                <span className="font-semibold text-slate-900">{selectedClaim.productName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Claimed Quantity:</span>
                <span className="font-mono font-bold text-rose-600">{selectedClaim.claimedQuantity} Units Defective</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Defect Category:</span>
                <span className="font-semibold text-slate-800">{selectedClaim.defectCategory}</span>
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">Dealer Issue Description:</span>
                <p className="p-2 bg-white rounded border border-slate-200 text-slate-800 italic">
                  "{selectedClaim.issueDescription}"
                </p>
              </div>
              {selectedClaim.contactPerson && (
                <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-200">
                  Contact: {selectedClaim.contactPerson} ({selectedClaim.contactPhone})
                </div>
              )}
            </div>

            {/* Status Update Form */}
            <form onSubmit={handleUpdateStatus} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Workflow Lifecycle Status *
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-semibold"
                >
                  <option value="SUBMITTED">SUBMITTED (Initial Notification)</option>
                  <option value="UNDER_REVIEW">UNDER REVIEW (Inspection / Testing)</option>
                  <option value="APPROVED">APPROVED (Repair / Replacement Accepted)</option>
                  <option value="IN_REPAIR">IN REPAIR (Hardware Fix in Progress)</option>
                  <option value="RESOLVED">RESOLVED (Replacement / Fix Dispatched)</option>
                  <option value="REJECTED">REJECTED (Claim Denied)</option>
                </select>
              </div>

              {newStatus === 'REJECTED' && (
                <div>
                  <label className="block text-[11px] font-bold text-rose-700 uppercase mb-1">
                    Rejection Reason *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Specify why warranty is rejected (e.g. physical burn, lightning damage, tampered seal)..."
                    className="w-full px-3 py-2 text-xs border border-rose-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Admin Resolution Remarks
                </label>
                <textarea
                  rows={2}
                  value={adminRemarks}
                  onChange={(e) => setAdminRemarks(e.target.value)}
                  placeholder="Internal notes, RMA tracking number, replacement courier details..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedClaim(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md disabled:opacity-50"
                >
                  {updating ? 'Updating...' : 'Save Claim Status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* File New Claim Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative my-8">
            <button
              onClick={() => setIsCreateModalOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-lg font-black text-slate-900">File Warranty Claim</h3>
              <p className="text-xs text-slate-500">
                Record a defect report against an active product lot on behalf of an authorized dealer
              </p>
            </div>

            {createError && (
              <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {createError}
              </div>
            )}

            {/* Mode Selection Tabs */}
            <div className="flex p-1 bg-slate-100 rounded-xl mb-4">
              <button
                type="button"
                onClick={() => {
                  setClaimMode('qr');
                  setCreateError(null);
                }}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                  claimMode === 'qr' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" /> Individual Product QR
              </button>
              <button
                type="button"
                onClick={() => {
                  setClaimMode('lot');
                  setCreateError(null);
                  if (lots.length > 0 && !createFormData.lotId) {
                    setCreateFormData((prev) => ({ ...prev, lotId: lots[0].lotId }));
                  }
                }}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                  claimMode === 'lot' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'
                }`}
              >
                From Lot Dropdown
              </button>
            </div>

            <form onSubmit={handleCreateClaim} className="space-y-3.5">
              {claimMode === 'qr' ? (
                /* QR Mode */
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase">
                    Scan or Enter Product QR ID / Token *
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="e.g. GS-QR-202611-0001 or UUID token..."
                      value={scannedQrInput}
                      onChange={(e) => setScannedQrInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleResolveQr(scannedQrInput);
                        }
                      }}
                      className="flex-1 px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleResolveQr(scannedQrInput)}
                      disabled={resolvingQr || !scannedQrInput.trim()}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold disabled:opacity-50"
                    >
                      {resolvingQr ? 'Verifying...' : 'Verify'}
                    </button>
                  </div>

                  {/* Verified QR Card */}
                  {resolvedProductQr && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-emerald-800 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Verified Active Product
                        </span>
                        <span className="font-mono font-bold text-emerald-700">{resolvedProductQr.qrId}</span>
                      </div>
                      <p className="text-slate-800 font-semibold">{resolvedProductQr.productModel} — {resolvedProductQr.productName}</p>
                      <p className="text-slate-600 text-[11px]">Dealer: {resolvedProductQr.dealerName}</p>
                      <p className="text-slate-500 text-[11px] font-mono">Lot: {resolvedProductQr.lotNumber} | Warranty till: {resolvedProductQr.warrantyExpiryDate}</p>
                    </div>
                  )}
                </div>
              ) : (
                /* Lot Mode */
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Target Product Lot *
                  </label>
                  {loadingLots ? (
                    <div className="text-xs text-slate-400 py-2">Loading lots...</div>
                  ) : (
                    <select
                      required
                      value={createFormData.lotId}
                      onChange={(e) => setCreateFormData({ ...createFormData, lotId: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">-- Select Allocated Lot --</option>
                      {lots.map((lot) => (
                        <option key={lot.lotId} value={lot.lotId}>
                          {lot.lotNumber} • {lot.productName} • {lot.dealerName} ({lot.quantity} units, exp: {lot.warrantyExpiryDate})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Defective Quantity *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={createFormData.claimedQuantity}
                    onChange={(e) => setCreateFormData({ ...createFormData, claimedQuantity: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Defect Category *
                  </label>
                  <select
                    value={createFormData.defectCategory}
                    onChange={(e) => setCreateFormData({ ...createFormData, defectCategory: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="SENSOR_FAILURE">Sensor / Image Failure</option>
                    <option value="NO_POWER">No Power / Board Short</option>
                    <option value="IR_CUT_FAILURE">IR-Cut Filter Stuck</option>
                    <option value="FIRMWARE_CRASH">Firmware / Bootloop</option>
                    <option value="PTZ_MOTOR_DEFECT">PTZ Motor / Mechanism</option>
                    <option value="PHYSICAL_DAMAGE">Transit / Physical Damage</option>
                    <option value="OTHER">Other Defect</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Issue Description & Symptoms *
                </label>
                <textarea
                  rows={3}
                  required
                  value={createFormData.issueDescription}
                  onChange={(e) => setCreateFormData({ ...createFormData, issueDescription: e.target.value })}
                  placeholder="Describe observed defects, test bench symptoms, or customer report..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Contact Person</label>
                  <input
                    type="text"
                    value={createFormData.contactPerson}
                    onChange={(e) => setCreateFormData({ ...createFormData, contactPerson: e.target.value })}
                    placeholder="Contact Name"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={createFormData.contactPhone}
                    onChange={(e) => setCreateFormData({ ...createFormData, contactPhone: e.target.value })}
                    placeholder="Phone"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Contact Email</label>
                  <input
                    type="email"
                    value={createFormData.contactEmail}
                    onChange={(e) => setCreateFormData({ ...createFormData, contactEmail: e.target.value })}
                    placeholder="Email"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCreate}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md disabled:opacity-50"
                >
                  {submittingCreate ? 'Filing Claim...' : 'Submit Claim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
