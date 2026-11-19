import React, { useState, useEffect } from 'react';
import { Settings, Save, Image, Plus, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useWebsite } from '../../context/WebsiteContext';
import api from '../../services/api';
import SafeImage from '../../components/common/SafeImage';

export default function AdminSettingsPage() {
  const { settings, refreshGlobalData } = useWebsite();

  const [form, setForm] = useState({
    siteName: '',
    tagline: '',
    phone: '',
    whatsappNumber: '',
    email: '',
    address: '',
    workingHours: ''
  });

  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Banner add modal
  const [newBanner, setNewBanner] = useState({
    title: '',
    subtitle: '',
    ctaText: 'Explore Products',
    ctaUrl: '/products',
    imageUrl: '/assets/categories/cctv.png'
  });
  const [bannerModalOpen, setBannerModalOpen] = useState(false);

  useEffect(() => {
    if (settings) {
      setForm({
        siteName: settings.siteName || '',
        tagline: settings.tagline || '',
        phone: settings.phone || '',
        whatsappNumber: settings.whatsappNumber || '',
        email: settings.email || '',
        address: settings.address || '',
        workingHours: settings.workingHours || ''
      });
    }
  }, [settings]);

  const loadBanners = async () => {
    try {
      const res = await api.get('/settings/banners?includeInactive=true');
      if (res.data.success) {
        setBanners(res.data.banners);
      }
    } catch (err) {
      console.error('Error loading banners:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBanners();
  }, []);

  const handleSettingsSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');

    try {
      await api.put('/settings', form);
      setSuccessMsg('Website contact & business information updated successfully!');
      refreshGlobalData();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to update settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddBanner = async (e) => {
    e.preventDefault();
    try {
      await api.post('/settings/banners', newBanner);
      setBannerModalOpen(false);
      setNewBanner({
        title: '',
        subtitle: '',
        ctaText: 'Explore Products',
        ctaUrl: '/products',
        imageUrl: '/assets/categories/cctv.png'
      });
      loadBanners();
      refreshGlobalData();
    } catch (err) {
      alert('Failed to add banner.');
    }
  };

  const handleDeleteBanner = async (id) => {
    if (!window.confirm('Delete this banner?')) return;
    try {
      await api.delete(`/settings/banners/${id}`);
      loadBanners();
      refreshGlobalData();
    } catch (err) {
      alert('Failed to delete banner.');
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Website Settings & Banners</h1>
        <p className="text-xs text-slate-500 mt-1">Configure business contact details and hero carousel visuals.</p>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3 rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Settings Form */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 border-b pb-3 flex items-center gap-2">
          <Settings className="w-4 h-4 text-sky-600" />
          <span>Contact & Corporate Identity Information</span>
        </h2>

        <form onSubmit={handleSettingsSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Company / Brand Name</label>
              <input
                type="text"
                value={form.siteName}
                onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Tagline</label>
              <input
                type="text"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Primary Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-medium"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">WhatsApp Number (e.g. 918308209470)</label>
              <input
                type="text"
                value={form.whatsappNumber}
                onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-medium"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Sales Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Business Address (Sangamner HQ)</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Working Hours</label>
            <input
              type="text"
              value={form.workingHours}
              onChange={(e) => setForm({ ...form, workingHours: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-[#0B192C] hover:bg-sky-800 text-white rounded-xl font-bold flex items-center gap-2 cursor-pointer shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving Changes...' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Hero Banners Management */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Image className="w-4 h-4 text-sky-600" />
              <span>Homepage Hero Banners</span>
            </h2>
            <p className="text-xs text-slate-500">Visual banners displayed on the homepage slider</p>
          </div>

          <button
            onClick={() => setBannerModalOpen(true)}
            className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Banner</span>
          </button>
        </div>

        <div className="space-y-3">
          {banners.map((b) => (
            <div
              key={b.id}
              className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-4 bg-slate-50"
            >
              <SafeImage
                src={b.imageUrl}
                type="banner"
                alt={b.title}
                className="w-14 h-14 object-contain bg-white rounded-lg p-1 border border-slate-200"
              />
              <div className="flex-1 min-w-0">
                <span className="font-bold text-slate-900 text-xs block">{b.title}</span>
                <span className="text-[11px] text-slate-500 block truncate">{b.subtitle}</span>
                <span className="text-[10px] text-sky-600 font-semibold">{b.ctaText} → {b.ctaUrl}</span>
              </div>
              <button
                onClick={() => handleDeleteBanner(b.id)}
                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Add Banner Modal */}
      {bannerModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border">
            <h3 className="font-bold text-base text-slate-900">Add Homepage Banner</h3>
            <form onSubmit={handleAddBanner} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Banner Title *</label>
                <input
                  type="text"
                  required
                  value={newBanner.title}
                  onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })}
                  placeholder="e.g. 4K Ultra HD Bullet Cameras"
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Subtitle</label>
                <input
                  type="text"
                  value={newBanner.subtitle}
                  onChange={(e) => setNewBanner({ ...newBanner, subtitle: e.target.value })}
                  placeholder="Brief description..."
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Image URL</label>
                <input
                  type="text"
                  value={newBanner.imageUrl}
                  onChange={(e) => setNewBanner({ ...newBanner, imageUrl: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">CTA Button Text</label>
                  <input
                    type="text"
                    value={newBanner.ctaText}
                    onChange={(e) => setNewBanner({ ...newBanner, ctaText: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">CTA URL</label>
                  <input
                    type="text"
                    value={newBanner.ctaUrl}
                    onChange={(e) => setNewBanner({ ...newBanner, ctaUrl: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-3 border-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBannerModalOpen(false)}
                  className="px-4 py-2 border rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0B192C] text-white rounded-lg font-bold"
                >
                  Create Banner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
