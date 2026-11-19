import React, { useState, useEffect } from 'react';
import {
  ScanLine, Search, Filter, Printer, Download,
  ExternalLink, Eye, Copy, Check, Package, QrCode
} from 'lucide-react';
import api from '../../services/api';

export default function AdminQrManagementPage() {
  const [units, setUnits] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [productId, setProductId] = useState('');
  const [inventoryStatus, setInventoryStatus] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    fetchUnits();
  }, [page, search, productId, inventoryStatus]);

  const fetchProducts = async () => {
    try {
      const res = await api.get('/products?limit=100');
      if (res.data?.success) {
        setProducts(res.data.products || []);
      }
    } catch (err) {
      console.error('Failed to load products:', err);
    }
  };

  const fetchUnits = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 12,
        search: search.trim() || undefined,
        ...(productId && { productId }),
        ...(inventoryStatus && { inventoryStatus })
      };

      const res = await api.get('/admin/product-units', { params });
      if (res.data?.success) {
        setUnits(res.data.units || []);
      }
    } catch (err) {
      console.error('Failed to fetch units:', err);
    } finally {
      setLoading(false);
    }
  };

  const printSingleSticker = (unit) => {
    const printWindow = window.open('', '_blank', 'width=500,height=600');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>GS Vision Sticker - ${unit.serialNumber}</title>
          <style>
            @page { size: 2.5in 2in; margin: 0; }
            body {
              font-family: Arial, sans-serif;
              margin: 0;
              padding: 6px;
              width: 2.4in;
              height: 1.9in;
              box-sizing: border-box;
              text-align: center;
              border: 1px dashed #666;
            }
            .header { font-size: 11px; font-weight: bold; color: #0B192C; margin-bottom: 2px; }
            .sub { font-size: 8px; color: #555; margin-bottom: 4px; }
            .qr { width: 85px; height: 85px; margin: 0 auto; display: block; }
            .serial { font-family: monospace; font-size: 9px; font-weight: bold; margin-top: 3px; }
            .meta { font-size: 7.5px; color: #333; margin-top: 2px; }
          </style>
        </head>
        <body>
          <div class="header">GS VISION SECURITY</div>
          <div class="sub">${unit.product?.name?.substring(0, 32) || 'CCTV Security Camera'}</div>
          <img class="qr" src="${unit.qrCodeDataUrl}" alt="QR" />
          <div class="serial">S/N: ${unit.serialNumber}</div>
          <div class="meta">Model: ${unit.product?.modelNumber || 'N/A'} | Warranty: ${unit.warrantyDurationMonths}M</div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 400);
  };

  const printBatchStickers = () => {
    if (units.length === 0) return;
    const printWindow = window.open('', '_blank', 'width=800,height=900');
    const stickersHtml = units.map(u => `
      <div class="sticker">
        <div class="header">GS VISION SECURITY</div>
        <div class="sub">${u.product?.name?.substring(0, 28) || 'CCTV Security Camera'}</div>
        <img class="qr" src="${u.qrCodeDataUrl}" alt="QR" />
        <div class="serial">S/N: ${u.serialNumber}</div>
        <div class="meta">Model: ${u.product?.modelNumber || 'N/A'} | ${u.warrantyDurationMonths}M</div>
      </div>
    `).join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>GS Vision Batch Stickers</title>
          <style>
            @page { size: auto; margin: 10mm; }
            body { font-family: Arial, sans-serif; margin: 0; padding: 0; }
            .grid { display: flex; flex-wrap: wrap; gap: 8px; }
            .sticker {
              width: 2.3in;
              height: 1.85in;
              box-sizing: border-box;
              text-align: center;
              border: 1px dashed #999;
              padding: 5px;
              page-break-inside: avoid;
            }
            .header { font-size: 10px; font-weight: bold; color: #0B192C; }
            .sub { font-size: 7.5px; color: #555; margin-bottom: 2px; }
            .qr { width: 75px; height: 75px; margin: 0 auto; display: block; }
            .serial { font-family: monospace; font-size: 8.5px; font-weight: bold; margin-top: 2px; }
            .meta { font-size: 7px; color: #333; margin-top: 1px; }
          </style>
        </head>
        <body>
          <div class="grid">
            ${stickersHtml}
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <ScanLine className="w-6 h-6 text-sky-600" />
            QR Code & Box Label Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Download and print standard 2.5" x 2" retail box sticker labels for every physical product unit.
          </p>
        </div>
        <button
          onClick={printBatchStickers}
          disabled={units.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition-colors shadow-xs disabled:opacity-50"
        >
          <Printer className="w-4 h-4" />
          Batch Print Stickers ({units.length})
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search serial number, model..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
          />
        </div>

        <select
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none text-slate-700"
        >
          <option value="">All Models</option>
          {products.map(p => (
            <option key={p.id} value={p.id}>{p.name} ({p.modelNumber})</option>
          ))}
        </select>

        <select
          value={inventoryStatus}
          onChange={(e) => setInventoryStatus(e.target.value)}
          className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none text-slate-700"
        >
          <option value="">All Inventory Statuses</option>
          <option value="IN_STOCK">IN STOCK</option>
          <option value="SOLD">SOLD</option>
        </select>
      </div>

      {/* Grid of Box Labels */}
      {loading ? (
        <div className="py-20 text-center text-slate-400">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-sky-600 mb-2"></div>
          <p>Loading box labels...</p>
        </div>
      ) : units.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
          <QrCode className="w-12 h-12 mx-auto text-slate-300 mb-2" />
          <p className="font-semibold text-slate-800">No QR Labels Found</p>
          <p className="text-xs text-slate-400 mt-1">Create product units first to generate box QR labels.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {units.map((unit) => (
            <div
              key={unit.id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col justify-between hover:border-sky-300 transition-all group"
            >
              {/* Sticker Card */}
              <div className="space-y-2 text-center">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 border-b border-slate-100 pb-1.5">
                  <span className="font-semibold text-slate-700">{unit.inventoryStatus}</span>
                  <span>{unit.unitId}</span>
                </div>

                <div className="font-bold text-xs text-[#0B192C] tracking-wide mt-1">
                  GS VISION SECURITY
                </div>
                <p className="text-xs text-slate-600 line-clamp-1 font-medium">
                  {unit.product?.name}
                </p>

                {/* Box QR Code */}
                <div className="p-2 bg-slate-50 rounded-xl border border-slate-200/60 inline-block mx-auto group-hover:scale-105 transition-transform">
                  <img
                    src={unit.qrCodeDataUrl}
                    alt={unit.serialNumber}
                    className="w-32 h-32 mx-auto bg-white rounded-lg p-1"
                  />
                </div>

                <div className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md inline-block">
                  S/N: {unit.serialNumber}
                </div>

                <p className="text-[11px] text-slate-500">
                  Model: <span className="font-mono">{unit.product?.modelNumber}</span> | {unit.warrantyDurationMonths}M Warranty
                </p>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-1.5 mt-3">
                <button
                  onClick={() => printSingleSticker(unit)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 text-sky-700 text-xs font-semibold hover:bg-sky-100 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>

                <a
                  href={unit.qrCodeDataUrl}
                  download={`GS-QR-${unit.serialNumber}.png`}
                  className="inline-flex items-center justify-center p-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
                  title="Download PNG"
                >
                  <Download className="w-3.5 h-3.5" />
                </a>

                <a
                  href={`/warranty/${unit.qrToken}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center p-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
                  title="Open Public Warranty URL"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
