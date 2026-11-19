import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Package, FolderTree, MessageSquare, ShieldCheck,
  TrendingUp, Clock, CheckCircle2, AlertCircle, ArrowRight
} from 'lucide-react';
import api from '../../services/api';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [recentEnquiries, setRecentEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        const res = await api.get('/settings/dashboard-stats');
        if (res.data.success) {
          setStats(res.data.stats);
          setRecentEnquiries(res.data.recentEnquiries || []);
        }
      } catch (err) {
        console.error('Failed to load dashboard stats:', err);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  return (
    <div className="space-y-8">
      {/* Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Control Dashboard</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Real-time summary of GS Vision product catalog, active enquiries, and security hardware.
        </p>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block uppercase">Total Products</span>
            <span className="text-2xl font-bold text-slate-900 mt-1 block">
              {loading ? '...' : stats?.totalProducts || 0}
            </span>
            <Link to="/admin/products" className="text-[11px] font-bold text-sky-600 hover:underline mt-1 block">
              Manage Catalog →
            </Link>
          </div>
          <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
            <Package className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block uppercase">Categories</span>
            <span className="text-2xl font-bold text-slate-900 mt-1 block">
              {loading ? '...' : stats?.totalCategories || 0}
            </span>
            <Link to="/admin/categories" className="text-[11px] font-bold text-sky-600 hover:underline mt-1 block">
              View Categories →
            </Link>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <FolderTree className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block uppercase">New Enquiries</span>
            <span className="text-2xl font-bold text-amber-600 mt-1 block">
              {loading ? '...' : stats?.newProductEnquiries || 0}
            </span>
            <Link to="/admin/enquiries" className="text-[11px] font-bold text-amber-600 hover:underline mt-1 block">
              Review Quotes →
            </Link>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <MessageSquare className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block uppercase">Security Solutions</span>
            <span className="text-2xl font-bold text-slate-900 mt-1 block">
              {loading ? '...' : stats?.totalSolutions || 0}
            </span>
            <span className="text-[11px] text-slate-400 mt-1 block">Industry Architectures</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Recent Enquiries Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
        <div className="flex items-center justify-between border-b pb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent Customer Product Enquiries</h2>
            <p className="text-xs text-slate-500">Latest wholesale quote requests and customer queries</p>
          </div>
          <Link
            to="/admin/enquiries"
            className="text-xs font-bold text-sky-600 hover:text-sky-800 flex items-center gap-1"
          >
            <span>All Enquiries</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentEnquiries.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 uppercase font-semibold text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Customer Name</th>
                  <th className="py-3 px-4">Mobile</th>
                  <th className="py-3 px-4">Product Inquired</th>
                  <th className="py-3 px-4">Qty</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentEnquiries.map((enq) => (
                  <tr key={enq.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 whitespace-nowrap text-slate-400">
                      {new Date(enq.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {enq.fullName}
                      {enq.companyName && (
                        <span className="block text-[11px] font-normal text-slate-400">{enq.companyName}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono font-medium">{enq.mobile}</td>
                    <td className="py-3 px-4 font-medium text-slate-800">
                      {enq.product?.name ? `${enq.product.name} (${enq.product.modelNumber})` : 'General Range'}
                    </td>
                    <td className="py-3 px-4 font-bold">{enq.quantity || 1}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        enq.status === 'NEW'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {enq.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-slate-400">
            No customer enquiries recorded yet.
          </div>
        )}
      </div>
    </div>
  );
}
