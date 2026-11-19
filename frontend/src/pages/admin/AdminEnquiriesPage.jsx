import React, { useState, useEffect } from 'react';
import {
  MessageSquare, Phone, Mail, Clock, CheckCircle2,
  Trash2, MessageCircle, RefreshCw, UserCheck
} from 'lucide-react';
import api from '../../services/api';

export default function AdminEnquiriesPage() {
  const [activeTab, setActiveTab] = useState('product'); // 'product' or 'contact'
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadEnquiries = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/enquiries?type=${activeTab}&limit=50`);
      if (res.data.success) {
        setEnquiries(res.data.enquiries);
      }
    } catch (err) {
      console.error('Failed to load enquiries:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEnquiries();
  }, [activeTab]);

  const handleStatusChange = async (id, newStatus) => {
    try {
      await api.put(`/enquiries/${id}/status`, {
        type: activeTab,
        status: newStatus
      });
      loadEnquiries();
    } catch (err) {
      alert('Failed to update status.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this enquiry?')) return;
    try {
      await api.delete(`/enquiries/${id}?type=${activeTab}`);
      loadEnquiries();
    } catch (err) {
      alert('Failed to delete enquiry.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Customer Enquiries & Quotations</h1>
          <p className="text-xs text-slate-500 mt-1">Review, track status, and follow up directly on customer requirements.</p>
        </div>

        {/* Tab switch */}
        <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setActiveTab('product')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'product' ? 'bg-[#0B192C] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Product Quotations
          </button>
          <button
            onClick={() => setActiveTab('contact')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'contact' ? 'bg-[#0B192C] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            General Messages
          </button>
        </div>
      </div>

      {/* Enquiries List */}
      <div className="space-y-4">
        {loading ? (
          <div className="bg-white p-8 rounded-2xl border text-center text-xs text-slate-400">Loading enquiries...</div>
        ) : enquiries.length > 0 ? (
          enquiries.map((enq) => {
            const cleanPhone = enq.mobile.replace(/[^0-9]/g, '');
            const whatsappLink = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(
              `Hello ${enq.fullName}, regarding your enquiry on GS Vision Smart Security website...`
            )}`;

            return (
              <div
                key={enq.id}
                className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4 hover:border-sky-300 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-900 text-sm">{enq.fullName}</span>
                    {enq.companyName && (
                      <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-medium">
                        {enq.companyName}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-slate-400">
                      {new Date(enq.createdAt).toLocaleString()}
                    </span>

                    {/* Status Selector */}
                    <select
                      value={enq.status}
                      onChange={(e) => handleStatusChange(enq.id, e.target.value)}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border focus:outline-hidden cursor-pointer ${
                        enq.status === 'NEW'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : enq.status === 'CONTACTED'
                          ? 'bg-sky-50 text-sky-800 border-sky-200'
                          : enq.status === 'QUOTED'
                          ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      }`}
                    >
                      <option value="NEW">NEW</option>
                      <option value="CONTACTED">CONTACTED</option>
                      <option value="QUOTED">QUOTED</option>
                      <option value="CLOSED">CLOSED</option>
                    </select>

                    <button
                      onClick={() => handleDelete(enq.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Body info */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                  <div className="md:col-span-8 space-y-2">
                    {enq.product && (
                      <div className="bg-sky-50 border border-sky-100 rounded-lg p-2 flex items-center gap-2">
                        <span className="font-bold text-sky-900">Inquired Product:</span>
                        <span className="text-sky-700 font-semibold">{enq.product.name} ({enq.product.modelNumber})</span>
                        <span className="text-slate-500 font-bold ml-auto">Qty: {enq.quantity || 1}</span>
                      </div>
                    )}

                    {enq.subject && (
                      <div className="font-bold text-slate-800">
                        Subject: <span className="font-normal text-slate-600">{enq.subject}</span>
                      </div>
                    )}

                    <p className="text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 whitespace-pre-wrap leading-relaxed">
                      {enq.message}
                    </p>
                  </div>

                  {/* Customer Quick Actions */}
                  <div className="md:col-span-4 bg-slate-50 p-3.5 rounded-xl border border-slate-100 space-y-2.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Direct Contact Actions
                    </span>

                    <a
                      href={`tel:${enq.mobile}`}
                      className="flex items-center gap-2 text-slate-800 hover:text-sky-600 font-bold"
                    >
                      <Phone className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>{enq.mobile}</span>
                    </a>

                    {enq.email && (
                      <a
                        href={`mailto:${enq.email}`}
                        className="flex items-center gap-2 text-slate-600 hover:text-sky-600 truncate"
                      >
                        <Mail className="w-4 h-4 text-sky-600 shrink-0" />
                        <span className="truncate">{enq.email}</span>
                      </a>
                    )}

                    <div className="pt-1">
                      <a
                        href={whatsappLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-1.5 px-3 bg-[#25D366] hover:bg-[#20ba59] text-white rounded-lg font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Chat on WhatsApp</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-white p-12 rounded-2xl border text-center text-xs text-slate-400">
            No enquiries recorded in this section yet.
          </div>
        )}
      </div>
    </div>
  );
}
