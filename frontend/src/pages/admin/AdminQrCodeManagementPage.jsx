import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  ScanLine, QrCode, Search, Download, Printer, Shield, CheckCircle2,
  ExternalLink, Copy, Check, Filter, RefreshCw
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminQrCodeManagementPage() {
  const { token } = useAuth();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [copiedToken, setCopiedToken] = useState(false);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/registrations', {
        headers: { Authorization: `Bearer ${token}` },
        params: { limit: 50, search: search.trim() || undefined }
      });
      if (res.data?.success) {
        setProducts(res.data.data);
        if (res.data.data.length > 0 && !selectedProduct) {
          setSelectedProduct(res.data.data[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load QR items:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchProducts();
  };

  const handleDownloadSingleQr = (prod) => {
    if (!prod?.qrCodeDataUrl) return;
    const link = document.createElement('a');
    link.href = prod.qrCodeDataUrl;
    link.download = `GS-VISION-QR-${prod.serialNumber}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyUrl = (url) => {
    navigator.clipboard.writeText(url);
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 2000);
  };

  const handlePrintLabel = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B192C]">QR Code Management</h1>
          <p className="text-xs text-slate-500 mt-1">
            Generate, inspect, download, and print security QR code labels for physical hardware affixation.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handlePrintLabel}
            className="inline-flex items-center gap-2 bg-[#0B192C] hover:bg-sky-800 text-white text-xs font-bold py-2.5 px-4 rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-sky-400" />
            <span>Print Current Label</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Product Search & List */}
        <div className="lg:col-span-5 bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
          <form onSubmit={handleSearchSubmit} className="relative">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search serial, model, or customer..."
              className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          </form>

          <div className="divide-y divide-slate-100 max-h-[580px] overflow-y-auto">
            {loading ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading products...</div>
            ) : products.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">No products found.</div>
            ) : (
              products.map((p) => {
                const isSelected = selectedProduct?.id === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => setSelectedProduct(p)}
                    className={`w-full text-left p-3 rounded-xl transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-sky-50/80 border border-sky-200 text-slate-900 shadow-2xs'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="space-y-0.5 max-w-[240px]">
                      <div className="text-xs font-bold truncate">{p.productName}</div>
                      <div className="text-[11px] font-mono text-slate-500">
                        SN: <span className="font-bold text-slate-700">{p.serialNumber}</span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {p.customerName} • {p.modelNumber}
                      </div>
                    </div>
                    {p.qrCodeDataUrl && (
                      <img
                        src={p.qrCodeDataUrl}
                        alt="QR thumb"
                        className="w-10 h-10 bg-white p-0.5 rounded-md border border-slate-200 shrink-0"
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: High-Resolution Label Sticker Preview */}
        <div className="lg:col-span-7 space-y-4">
          {selectedProduct ? (
            <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-6 space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <ScanLine className="w-4 h-4 text-sky-600" />
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                    Physical QR Label Sticker Preview
                  </h2>
                </div>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-bold">
                  2.5" x 2" Label Standard
                </span>
              </div>

              {/* Physical Label Card Simulation */}
              <div
                id="printable-label"
                className="max-w-md mx-auto bg-white border-2 border-slate-900 rounded-xl p-5 shadow-md flex items-center gap-5 text-slate-900"
              >
                {/* QR Code */}
                <div className="shrink-0 p-1 bg-white border border-slate-300 rounded-lg">
                  <img
                    src={selectedProduct.qrCodeDataUrl}
                    alt={`QR Code for ${selectedProduct.serialNumber}`}
                    className="w-32 h-32 object-contain"
                  />
                </div>

                {/* Hardware Spec Info */}
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-sky-700 shrink-0" />
                    <span className="font-black text-sm tracking-tight text-[#0B192C]">
                      GS VISION
                    </span>
                  </div>
                  <p className="text-[9px] uppercase tracking-wider font-bold text-slate-500">
                    Smart Vision • Smart Security
                  </p>

                  <div className="pt-1 text-[11px] space-y-0.5 font-medium text-slate-700">
                    <div className="truncate">
                      <span className="font-bold text-slate-900">Model:</span> {selectedProduct.modelNumber}
                    </div>
                    <div className="truncate font-mono">
                      <span className="font-bold text-slate-900">S/N:</span> {selectedProduct.serialNumber}
                    </div>
                    <div className="text-[9px] text-slate-500">
                      Scan to verify warranty & authenticity
                    </div>
                  </div>

                  <div className="pt-1">
                    <span className="inline-block text-[9px] font-bold bg-slate-900 text-white px-2 py-0.5 rounded-sm uppercase tracking-wider">
                      Genuine Security Hardware
                    </span>
                  </div>
                </div>
              </div>

              {/* Metadata & Actions */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-slate-400 block font-medium">Registration ID</span>
                    <span className="font-mono font-bold text-slate-800">{selectedProduct.registrationId}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Warranty Expiry</span>
                    <span className="font-bold text-emerald-800">
                      {new Date(selectedProduct.warrantyEndDate).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-slate-400 block font-medium">Encrypted Target URL:</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={selectedProduct.qrVerifyUrl}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-mono text-[11px] text-slate-600"
                    />
                    <button
                      onClick={() => handleCopyUrl(selectedProduct.qrVerifyUrl)}
                      className="px-2.5 py-1.5 bg-slate-200 hover:bg-slate-300 rounded-lg text-slate-700 font-bold shrink-0 cursor-pointer flex items-center gap-1"
                    >
                      {copiedToken ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedToken ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <a
                  href={selectedProduct.qrVerifyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:text-sky-800"
                >
                  <span>Test Scan Page in New Tab</span>
                  <ExternalLink className="w-3 h-3" />
                </a>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDownloadSingleQr(selectedProduct)}
                    className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold py-2 px-3.5 rounded-lg transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PNG</span>
                  </button>

                  <button
                    onClick={handlePrintLabel}
                    className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold py-2 px-3.5 rounded-lg transition-colors cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Label</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-12 text-center text-slate-400 text-sm">
              Select a registered product from the list to preview its QR code and print sticker label.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
