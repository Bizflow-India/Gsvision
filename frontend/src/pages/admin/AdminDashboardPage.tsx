import React, { useEffect, useState } from 'react';
import { adminApi } from '../../services/api';
import { DashboardStats, Lot } from '../../types';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/Badge';
import { LotStickerPrint } from '../../components/qr/LotStickerPrint';
import {
  Users,
  Cctv,
  Boxes,
  ShieldCheck,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  QrCode,
  PlusCircle,
  FileDown,
  ArrowRight,
  TrendingUp,
  X
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export const AdminDashboardPage: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [slowLoading, setSlowLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedLotForSticker, setSelectedLotForSticker] = useState<Lot | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    setError(null);
    setSlowLoading(false);
    const slowTimer = window.setTimeout(() => setSlowLoading(true), 3000);
    try {
      const res = await adminApi.getDashboardStats();
      if (res.data.success) {
        setStats(res.data.data);
      } else {
        setError(res.data.message || 'Unable to load dashboard statistics.');
      }
    } catch (err: any) {
      console.error('Failed to load dashboard statistics', err);
      setError(err.response?.data?.message || err.message || 'Server took too long to respond.');
    } finally {
      window.clearTimeout(slowTimer);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[60vh] gap-3 text-center">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-semibold text-slate-700">Loading dashboard metrics...</p>
        {slowLoading && (
          <p className="text-xs text-slate-500 max-w-md">
            Waking up the cloud backend server after inactivity. This first request can take 30–45 seconds; subsequent pages will load much faster.
          </p>
        )}
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 max-w-md">
          <p className="text-sm font-bold text-red-700">Failed to load dashboard</p>
          <p className="text-xs text-red-600 mt-1">{error}</p>
        </div>
        <button
          onClick={fetchStats}
          className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700"
        >
          Retry Loading Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Executive Dashboard</h1>
          <p className="text-xs text-slate-500 mt-1">
            GS Vision – B2B CCTV Dealer Distribution, Lot Allocation & Warranty Tracking
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => navigate('/admin/qr-inventory')}
            className="px-4 py-2 bg-cyan-600 text-white rounded-xl text-xs font-bold hover:bg-cyan-700 flex items-center gap-1.5 shadow-sm shadow-cyan-500/20"
          >
            <QrCode className="w-4 h-4" /> QR Inventory
          </button>
          <button
            onClick={() => navigate('/admin/lots?create=true')}
            className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 flex items-center gap-1.5 shadow-sm shadow-blue-500/20"
          >
            <PlusCircle className="w-4 h-4" /> Allocate Lot
          </button>
          <button
            onClick={() => navigate('/admin/dealers?add=true')}
            className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 flex items-center gap-1.5"
          >
            <Users className="w-4 h-4" /> Add Dealer
          </button>
          <button
            onClick={() => adminApi.exportLotsCsv()}
            className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-200 flex items-center gap-1.5 border border-slate-200 cursor-pointer transition-colors"
          >
            <FileDown className="w-4 h-4" /> Export Lots CSV
          </button>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total CCTV Lots"
          value={stats?.totalLots || 0}
          subtitle={`${stats?.totalUnitsAllocated || 0} Total Units Allocated`}
          icon={Boxes}
          variant="blue"
        />
        <StatCard
          title="Active Warranties"
          value={stats?.activeWarranties || 0}
          subtitle="Lots within valid warranty terms"
          icon={ShieldCheck}
          variant="emerald"
        />
        <StatCard
          title="Expiring Soon"
          value={stats?.expiringSoonWarranties || 0}
          subtitle="Expires within 30 days"
          icon={AlertTriangle}
          variant="amber"
        />
        <StatCard
          title="Expired Warranties"
          value={stats?.expiredWarranties || 0}
          subtitle="Warranty period completed"
          icon={Clock}
          variant="rose"
        />
      </div>

      {/* Physical QR Inventory Overview Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
              Product QR Batches
            </span>
            <p className="text-2xl font-black text-slate-900 mt-1">
              {(stats?.totalBatches || stats?.totalQrCodesGenerated || 0).toLocaleString()}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Common lot/batch QR codes</p>
          </div>
          <Link
            to="/admin/qr-inventory"
            className="w-12 h-12 rounded-2xl bg-blue-50 hover:bg-blue-100 flex items-center justify-center text-blue-600 transition-colors"
            title="Open QR Inventory"
          >
            <QrCode className="w-6 h-6" />
          </Link>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
              Stock Available (Units)
            </span>
            <p className="text-2xl font-black text-emerald-600 mt-1">
              {(stats?.totalAvailableUnits || stats?.totalQrCodesUnallocated || 0).toLocaleString()}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Cameras ready for dealer allocation</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600">
              Allocated Units (Warranty Active)
            </span>
            <p className="text-2xl font-black text-purple-600 mt-1">
              {(stats?.totalAllocatedUnits || stats?.totalUnitsAllocated || 0).toLocaleString()}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Dispatched to dealers with active warranty</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-600">
            <Boxes className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Secondary Metrics: Dealers, Products, Claims */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Dealers"
          value={stats?.totalDealers || 0}
          subtitle={`${stats?.activeDealers || 0} Active Dealers`}
          icon={Users}
          variant="purple"
        />
        <StatCard
          title="CCTV Products"
          value={stats?.totalProducts || 0}
          subtitle="Active camera & recorder catalog"
          icon={Cctv}
          variant="slate"
        />
        <StatCard
          title="Pending Claims"
          value={stats?.pendingClaims || 0}
          subtitle="Needs inspection or review"
          icon={AlertTriangle}
          variant="amber"
        />
        <StatCard
          title="Resolved Claims"
          value={stats?.resolvedClaims || 0}
          subtitle={`${stats?.approvedClaims || 0} Approved / Replaced`}
          icon={CheckCircle2}
          variant="emerald"
        />
      </div>

      {/* Recent Lots & Claims Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Lots (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-extrabold text-base text-slate-900 tracking-tight">Recent Product Lots</h3>
              <p className="text-xs text-slate-500">Latest bulk CCTV allocations with common QR codes</p>
            </div>
            <Link
              to="/admin/lots"
              className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-y border-slate-100">
                <tr>
                  <th className="py-3 px-3">Lot Number</th>
                  <th className="py-3 px-3">Product</th>
                  <th className="py-3 px-3">Dealer</th>
                  <th className="py-3 px-3">Quantity</th>
                  <th className="py-3 px-3">Warranty Expiry</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Sticker</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats?.recentLots && stats.recentLots.length > 0 ? (
                  stats.recentLots.map((lot) => (
                    <tr key={lot.lotId} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-3 font-mono font-bold text-slate-900">{lot.lotNumber}</td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-800">{lot.productName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{lot.productModel}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-700 max-w-[150px] truncate">{lot.dealerName}</td>
                      <td className="py-3 px-3 font-mono font-bold text-blue-700">{lot.quantity} Units</td>
                      <td className="py-3 px-3 font-mono text-slate-600">{lot.warrantyExpiryDate}</td>
                      <td className="py-3 px-3">
                        <StatusBadge status={lot.warrantyStatus} />
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => setSelectedLotForSticker(lot)}
                          className="px-2.5 py-1 text-[11px] font-bold bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg inline-flex items-center gap-1"
                        >
                          <QrCode className="w-3 h-3" /> QR
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="text-center py-8 text-slate-400 text-xs">
                      No product lots created yet. Click "Create New Lot" to get started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Claims & Status Highlights (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Recent Claims Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-base text-slate-900 tracking-tight">Recent Claims</h3>
              <Link to="/admin/warranty-status?tab=claims" className="text-xs font-bold text-blue-600 hover:underline">
                View All
              </Link>
            </div>

            <div className="space-y-3">
              {stats?.recentClaims && stats.recentClaims.length > 0 ? (
                stats.recentClaims.map((claim) => (
                  <div
                    key={claim.claimId}
                    className="p-3 rounded-xl border border-slate-100 bg-slate-50/60 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-slate-900">{claim.claimNumber}</span>
                      <StatusBadge status={claim.status} className="text-[10px]" />
                    </div>
                    <p className="text-xs text-slate-700 mt-1 font-medium">{claim.productName}</p>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                      <span>Defective: <strong>{claim.claimedQuantity} units</strong></span>
                      <span>{claim.defectCategory}</span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 text-center py-6">No warranty claims submitted yet.</p>
              )}
            </div>
          </div>

          {/* Activity Logs Stream */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-extrabold text-base text-slate-900 tracking-tight">System Activities</h3>
              <Link to="/admin/logs" className="text-xs font-bold text-blue-600 hover:underline">
                Logs
              </Link>
            </div>
            <div className="space-y-2.5">
              {stats?.recentActivities && stats.recentActivities.length > 0 ? (
                stats.recentActivities.slice(0, 4).map((act) => (
                  <div key={act.logId} className="text-xs text-slate-600 border-l-2 border-blue-500 pl-2.5 py-0.5">
                    <p className="font-semibold text-slate-800 text-[11px]">{act.description}</p>
                    <span className="text-[10px] text-slate-400 font-mono">{act.performedBy}</span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 text-center py-4">No recent activity.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* QR Sticker Print Modal */}
      {selectedLotForSticker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative">
            <button
              onClick={() => setSelectedLotForSticker(null)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-black text-slate-900 mb-4">Lot QR Code Box Sticker</h3>
            <LotStickerPrint lot={selectedLotForSticker} onClose={() => setSelectedLotForSticker(null)} />
          </div>
        </div>
      )}
    </div>
  );
};
