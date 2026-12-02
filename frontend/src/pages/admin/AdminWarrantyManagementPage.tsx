import React, { useEffect, useState } from 'react';
import { adminApi } from '../../services/api';
import { Lot } from '../../types';
import { StatusBadge } from '../../components/common/Badge';
import { ShieldCheck, Search, Filter, AlertTriangle, Clock, XCircle, Boxes, X } from 'lucide-react';

interface AdminWarrantyManagementPageProps {
  embedded?: boolean;
}

export const AdminWarrantyManagementPage: React.FC<AdminWarrantyManagementPageProps> = ({ embedded = false }) => {
  const [lots, setLots] = useState<Lot[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [voidModalLot, setVoidModalLot] = useState<Lot | null>(null);
  const [voidReason, setVoidReason] = useState('');

  useEffect(() => {
    fetchLots();
  }, [statusFilter]);

  const fetchLots = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getLots(
        search.trim() || undefined,
        undefined,
        undefined,
        statusFilter === 'ALL' ? undefined : statusFilter
      );
      if (res.data.success) {
        setLots(res.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load lots', err);
    } finally {
      setLoading(false);
    }
  };

  const handleVoidLot = async () => {
    if (!voidModalLot || !voidReason.trim()) return;
    try {
      await adminApi.voidLot(voidModalLot.lotId, voidReason.trim());
      setVoidModalLot(null);
      setVoidReason('');
      fetchLots();
    } catch (err: any) {
      alert('Failed to void warranty: ' + err.message);
    }
  };

  return (
    <div className={embedded ? 'space-y-4' : 'p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full'}>
      {/* Header */}
      {!embedded && (
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-blue-600" />
            Warranty Policy & Status Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Monitor real-time lot warranty expiration, lifecycle terms (1/2/3 yrs), and voiding overrides
          </p>
        </div>
      )}

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchLots();
          }}
          className="flex-1 flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search by lot number, dealer, CCTV model..."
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
            <option value="ALL">All Warranty Statuses</option>
            <option value="ACTIVE">Active Coverage</option>
            <option value="EXPIRING_SOON">Expiring Soon (30 Days)</option>
            <option value="EXPIRED">Expired</option>
            <option value="VOID">Voided</option>
          </select>
        </div>
      </div>

      {/* Warranty Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-4">Lot Number</th>
                <th className="py-3.5 px-4">CCTV Product</th>
                <th className="py-3.5 px-4">Allocated Dealer</th>
                <th className="py-3.5 px-4 text-center">Lot Quantity</th>
                <th className="py-3.5 px-4">Start Date</th>
                <th className="py-3.5 px-4">Warranty Expiry</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400 text-xs">
                    Loading warranty records...
                  </td>
                </tr>
              ) : lots.length > 0 ? (
                lots.map((lot) => (
                  <tr key={lot.lotId} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{lot.lotNumber}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{lot.productName}</div>
                      <div className="font-mono text-[10px] text-slate-500">{lot.productModel}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-800 font-medium">{lot.dealerName}</td>
                    <td className="py-3.5 px-4 text-center font-mono font-black text-blue-700">
                      {lot.quantity} Units
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">{lot.warrantyStartDate}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {lot.warrantyExpiryDate}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={lot.warrantyStatus} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {lot.warrantyStatus !== 'VOID' ? (
                        <button
                          onClick={() => setVoidModalLot(lot)}
                          className="px-2.5 py-1 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg"
                        >
                          Void Warranty
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400 line-through">Voided</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400 text-xs">
                    No warranty records matching filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Void Modal */}
      {voidModalLot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 relative">
            <button
              onClick={() => setVoidModalLot(null)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-base font-black text-slate-900 mb-1">Void Lot Warranty</h3>
            <p className="text-xs text-slate-600 mb-4">
              Enter reason for revoking warranty on Lot{' '}
              <strong className="font-mono text-slate-900">{voidModalLot.lotNumber}</strong>:
            </p>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Audit Rationale *</label>
              <textarea
                rows={3}
                required
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="e.g. Invoiced payment bounce, counterfeit hardware tampering..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => setVoidModalLot(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!voidReason.trim()}
                onClick={handleVoidLot}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl disabled:opacity-50"
              >
                Confirm Revocation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
