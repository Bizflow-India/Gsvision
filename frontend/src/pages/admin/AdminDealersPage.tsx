import React, { useEffect, useState } from 'react';
import { adminApi } from '../../services/api';
import { Dealer, Lot, WarrantyClaim } from '../../types';
import { StatusBadge } from '../../components/common/Badge';
import {
  Users,
  PlusCircle,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Phone,
  Mail,
  MapPin,
  Building,
  Boxes,
  ShieldCheck,
  X,
  FileSpreadsheet
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

export const AdminDealersPage: React.FC = () => {
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modal states
  const [searchParams, setSearchParams] = useSearchParams();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedDealer, setSelectedDealer] = useState<Dealer | null>(null);
  const [dealerLots, setDealerLots] = useState<Lot[]>([]);
  const [dealerClaims, setDealerClaims] = useState<WarrantyClaim[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    companyName: '',
    email: '',
    mobile: '',
    gstNumber: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (searchParams.get('add') === 'true') {
      setIsAddModalOpen(true);
    }
    fetchDealers();
  }, [searchParams]);

  const fetchDealers = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getDealers(search, statusFilter);
      if (res.data.success) {
        setDealers(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch dealers', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchDealers();
  };

  const handleToggleStatus = async (dealerId: string, currentStatus: string) => {
    const newActive = currentStatus !== 'ACTIVE';
    try {
      await adminApi.toggleDealerStatus(dealerId, newActive);
      fetchDealers();
    } catch (err: any) {
      alert('Failed to update status: ' + err.message);
    }
  };

  const handleOpenDetails = async (dealer: Dealer) => {
    setSelectedDealer(dealer);
    setDetailsLoading(true);
    try {
      const [lotsRes, claimsRes] = await Promise.all([
        adminApi.getDealerLots(dealer.dealerId),
        adminApi.getDealerClaims(dealer.dealerId),
      ]);
      setDealerLots(lotsRes.data.data || []);
      setDealerClaims(claimsRes.data.data || []);
    } catch (err) {
      console.error('Failed to load dealer history', err);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleCreateDealer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      await adminApi.createDealer(formData);
      setIsAddModalOpen(false);
      setFormData({
        name: '',
        companyName: '',
        email: '',
        mobile: '',
        gstNumber: '',
        address: '',
        city: '',
        state: '',
        pincode: '',
      });
      fetchDealers();
    } catch (err: any) {
      setFormError(err.response?.data?.message || err.message || 'Failed to create dealer');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            Dealer Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Authorize, manage, and inspect CCTV wholesale dealer accounts
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => adminApi.exportDealersCsv()}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export CSV
          </button>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm shadow-blue-500/20"
          >
            <PlusCircle className="w-4 h-4" /> Add New Dealer
          </button>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3">
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search by dealer code, company name, contact person, email, mobile..."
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
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setTimeout(fetchDealers, 50);
            }}
            className="text-xs border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            <option value="ALL">All Account Statuses</option>
            <option value="ACTIVE">Active Only</option>
            <option value="INACTIVE">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Dealers Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-4">Dealer Code</th>
                <th className="py-3.5 px-4">Company & Name</th>
                <th className="py-3.5 px-4">Contact Details</th>
                <th className="py-3.5 px-4">City / State</th>
                <th className="py-3.5 px-4 text-center">Lots Allocated</th>
                <th className="py-3.5 px-4 text-center">Units Received</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400 text-xs">
                    Loading dealer records...
                  </td>
                </tr>
              ) : dealers.length > 0 ? (
                dealers.map((dealer) => (
                  <tr key={dealer.dealerId} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{dealer.dealerCode}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 text-sm">{dealer.companyName}</div>
                      <div className="text-slate-500 text-[11px]">{dealer.name}</div>
                      {dealer.gstNumber && (
                        <span className="inline-block font-mono text-[9px] text-slate-400">
                          GST: {dealer.gstNumber}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-slate-700">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span>{dealer.email}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-700">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-mono">{dealer.mobile}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {dealer.city ? `${dealer.city}, ${dealer.state || ''}` : '–'}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-900">
                      {dealer.totalLotsAllocated || 0}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-blue-700">
                      {dealer.totalUnitsReceived || 0}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          dealer.accountStatus === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {dealer.accountStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => handleOpenDetails(dealer)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
                      >
                        View History
                      </button>
                      <button
                        onClick={() => handleToggleStatus(dealer.dealerId, dealer.accountStatus)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                          dealer.accountStatus === 'ACTIVE'
                            ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                            : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                        }`}
                      >
                        {dealer.accountStatus === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400 text-xs">
                    No dealers found matching your query. Click "Add New Dealer" to register one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Dealer Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative my-8">
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-black text-slate-900 mb-1">Register New CCTV Dealer</h3>
            <p className="text-xs text-slate-500 mb-4">
              Add authorized dealer company record and business profile details (managed internally)
            </p>

            {formError && (
              <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateDealer} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Company / Firm Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.companyName}
                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                    placeholder="e.g. Apex Security Systems"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Dealer Contact Person *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Vikram Mehta"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="dealer@company.com"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Mobile Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">GST Number (Optional)</label>
                <input
                  type="text"
                  value={formData.gstNumber}
                  onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
                  placeholder="27AAAAA0000A1Z5"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Street / Commercial Complex"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">City</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="Mumbai"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">State</label>
                  <input
                    type="text"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    placeholder="Maharashtra"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">PIN Code</label>
                  <input
                    type="text"
                    value={formData.pincode}
                    onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                    placeholder="400001"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Register Dealer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dealer Details & Allocation History Drawer */}
      {selectedDealer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 relative my-8">
            <button
              onClick={() => setSelectedDealer(null)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b border-slate-100 pb-4 mb-4">
              <span className="font-mono text-xs font-bold text-blue-600">{selectedDealer.dealerCode}</span>
              <h3 className="text-xl font-black text-slate-900">{selectedDealer.companyName}</h3>
              <p className="text-xs text-slate-500">{selectedDealer.name} • {selectedDealer.mobile} • {selectedDealer.email}</p>
            </div>

            {detailsLoading ? (
              <div className="py-12 text-center text-xs text-slate-400">Loading allocation and claim records...</div>
            ) : (
              <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-1">
                {/* Lots allocated */}
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Boxes className="w-4 h-4 text-blue-600" />
                    Allocated CCTV Lots ({dealerLots.length})
                  </h4>
                  {dealerLots.length > 0 ? (
                    <div className="space-y-2">
                      {dealerLots.map((lot) => (
                        <div key={lot.lotId} className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs flex items-center justify-between">
                          <div>
                            <span className="font-mono font-bold text-slate-900">{lot.lotNumber}</span>
                            <p className="text-slate-700 font-medium">{lot.productName}</p>
                            <span className="text-[10px] text-slate-500">Sale: {lot.saleDate} • Expires: {lot.warrantyExpiryDate}</span>
                          </div>
                          <div className="text-right">
                            <span className="font-mono font-black text-blue-700">{lot.quantity} Units</span>
                            <div><StatusBadge status={lot.warrantyStatus} className="text-[9px]" /></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">No lots allocated yet.</p>
                  )}
                </div>

                {/* Claims made */}
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Warranty Claims History ({dealerClaims.length})
                  </h4>
                  {dealerClaims.length > 0 ? (
                    <div className="space-y-2">
                      {dealerClaims.map((claim) => (
                        <div key={claim.claimId} className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs flex items-center justify-between">
                          <div>
                            <span className="font-mono font-bold text-slate-900">{claim.claimNumber}</span>
                            <p className="text-slate-700">{claim.issueDescription}</p>
                            <span className="text-[10px] text-slate-500">Lot: {claim.lotNumber} • Defective: {claim.claimedQuantity} units</span>
                          </div>
                          <div><StatusBadge status={claim.status} className="text-[9px]" /></div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">No warranty claims on record.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
