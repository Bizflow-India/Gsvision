import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi, qrInventoryApi } from '../../services/api';
import { Product, ProductInventorySummary, ProductQrCode } from '../../types';
import { ProductQrStickerModal } from '../../components/qr/ProductQrStickerModal';
import { ProductQrBatchPrintModal } from '../../components/qr/ProductQrBatchPrintModal';
import { QrScannerModal } from '../../components/common/QrScannerModal';
import {
  QrCode,
  Search,
  Download,
  Printer,
  Camera,
  Plus,
  Boxes,
  CheckCircle2,
  Clock,
  Layers,
  FileSpreadsheet,
  AlertCircle,
  Copy,
  Filter,
  Check,
  PackageCheck,
  ExternalLink,
  Eye,
  X,
  Cctv
} from 'lucide-react';

export const AdminQrInventoryPage: React.FC = () => {
  const [inventoryList, setInventoryList] = useState<ProductInventorySummary[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalProductTypes: 0,
    totalUnitsGenerated: 0,
    totalAllocatedUnits: 0,
    totalAvailableUnits: 0,
  });

  // Filters
  const [search, setSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<
    'ALL' | 'UNALLOCATED' | 'PARTIALLY_ALLOCATED' | 'ALLOCATED' | 'NOT_GENERATED'
  >('ALL');

  // Modals & Drawers
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [stickerQr, setStickerQr] = useState<ProductQrCode | null>(null);
  const [batchPrintList, setBatchPrintList] = useState<ProductQrCode[] | null>(null);
  const [selectedDetailProduct, setSelectedDetailProduct] = useState<ProductInventorySummary | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Generation form state
  const [genProductId, setGenProductId] = useState('');
  const [genQuantity, setGenQuantity] = useState<number>(100);
  const [genNotes, setGenNotes] = useState('');
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [generateSuccess, setGenerateSuccess] = useState<string | null>(null);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    fetchInventory();
  }, [selectedStatusFilter]);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      await fetchInventory();
    } catch (err) {
      console.error('Failed to load initial QR inventory data', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchInventory = async () => {
    try {
      // 1. Fetch products and all QRs in parallel for guaranteed fallback reliability
      const [prodRes, qrRes] = await Promise.all([
        adminApi.getProducts().catch(() => ({ data: { success: false, data: [] } })),
        qrInventoryApi.getAllQrs(undefined, undefined, undefined, 2000).catch(() => ({ data: { success: false, data: [] } })),
      ]);

      const loadedProducts: Product[] = (prodRes.data.success && prodRes.data.data) ? prodRes.data.data : [];
      const loadedQrs: ProductQrCode[] = (qrRes.data.success && qrRes.data.data) ? qrRes.data.data : [];

      setProducts(loadedProducts);
      if (loadedProducts.length > 0 && !genProductId) {
        setGenProductId(loadedProducts[0].productId);
      }

      // 2. Also attempt backend by-product endpoint
      let backendSummaries: ProductInventorySummary[] | null = null;
      try {
        const byProductRes = await qrInventoryApi.getInventoryByProduct(
          search || undefined,
          selectedStatusFilter !== 'ALL' ? selectedStatusFilter : undefined
        );
        if (byProductRes.data.success && byProductRes.data.data && byProductRes.data.data.length > 0) {
          backendSummaries = byProductRes.data.data;
        }
      } catch (e) {
        // Backend by-product endpoint may be unavailable if backend hasn't been reloaded yet; use client consolidation
      }

      // 3. If backend summary is available, use it; otherwise compute client-side consolidation
      let consolidated: ProductInventorySummary[] = [];
      if (backendSummaries && backendSummaries.length > 0) {
        consolidated = backendSummaries;
      } else {
        consolidated = consolidateClientInventory(loadedProducts, loadedQrs);
      }

      setInventoryList(consolidated);

      // Compute overall inventory totals
      let totalUnits = 0;
      let allocatedUnits = 0;
      let availableUnits = 0;

      for (const item of consolidated) {
        totalUnits += item.totalQuantity || 0;
        allocatedUnits += item.allocatedQuantity || 0;
        availableUnits += item.availableQuantity || 0;
      }

      setStats({
        totalProductTypes: consolidated.length,
        totalUnitsGenerated: totalUnits,
        totalAllocatedUnits: allocatedUnits,
        totalAvailableUnits: availableUnits,
      });
    } catch (err) {
      console.error('Failed to load product-wise inventory summary', err);
    }
  };

  // Client-side consolidation ensuring 100% resilience even before backend restart
  const consolidateClientInventory = (
    productsList: Product[],
    qrsList: ProductQrCode[]
  ): ProductInventorySummary[] => {
    const qrsByProductId = new Map<string, ProductQrCode[]>();
    const qrsByProductModel = new Map<string, ProductQrCode[]>();

    for (const qr of qrsList) {
      if (qr.productId) {
        const arr = qrsByProductId.get(qr.productId) || [];
        arr.push(qr);
        qrsByProductId.set(qr.productId, arr);
      }
      if (qr.productModel) {
        const key = qr.productModel.trim().toLowerCase();
        const arr = qrsByProductModel.get(key) || [];
        arr.push(qr);
        qrsByProductModel.set(key, arr);
      }
    }

    const summaries: ProductInventorySummary[] = [];
    const processedProductIds = new Set<string>();
    const processedModels = new Set<string>();

    for (const p of productsList) {
      processedProductIds.add(p.productId);
      if (p.modelNumber) {
        processedModels.add(p.modelNumber.trim().toLowerCase());
      }

      const matchedQrs =
        qrsByProductId.get(p.productId) ||
        (p.modelNumber ? qrsByProductModel.get(p.modelNumber.trim().toLowerCase()) : null) ||
        [];

      let total = 0;
      let alloc = 0;
      let primaryQr: ProductQrCode | null = null;

      for (const qr of matchedQrs) {
        const qTotal = qr.totalQuantity !== undefined && qr.totalQuantity > 0 ? qr.totalQuantity : 1;
        const qAlloc = qr.allocatedQuantity || 0;
        const qAvail = qr.availableQuantity !== undefined ? qr.availableQuantity : Math.max(0, qTotal - qAlloc);

        total += qTotal;
        alloc += qAlloc;

        if (!primaryQr) {
          primaryQr = qr;
        } else if (
          (primaryQr.availableQuantity !== undefined && primaryQr.availableQuantity <= 0 && qAvail > 0) ||
          (!primaryQr.qrCodeDataUrl && qr.qrCodeDataUrl)
        ) {
          primaryQr = qr;
        }
      }

      const avail = Math.max(0, total - alloc);
      const percent = total > 0 ? Math.min(100, Math.round((alloc / total) * 100)) : 0;

      let status: 'UNALLOCATED' | 'PARTIALLY_ALLOCATED' | 'ALLOCATED' | 'NOT_GENERATED';
      if (total === 0) {
        status = 'NOT_GENERATED';
      } else if (alloc === 0) {
        status = 'UNALLOCATED';
      } else if (avail === 0) {
        status = 'ALLOCATED';
      } else {
        status = 'PARTIALLY_ALLOCATED';
      }

      summaries.push({
        productId: p.productId,
        productCode: p.productCode,
        productName: p.name,
        productModel: p.modelNumber,
        category: p.category,
        imageUrl: p.imageUrl,
        defaultWarrantyYears: p.defaultWarrantyYears,
        commonQrId: primaryQr?.qrId,
        commonQrToken: primaryQr?.qrToken,
        commonQrDataUrl: primaryQr?.qrCodeDataUrl,
        primaryBatchId: primaryQr?.batchId,
        totalQuantity: total,
        allocatedQuantity: alloc,
        availableQuantity: avail,
        allocationPercentage: percent,
        status,
        batchCount: matchedQrs.length,
        batches: matchedQrs,
        lastGeneratedAt: primaryQr?.createdAt,
      });
    }

    // Process any orphaned QRs in inventory not matched to existing product list
    for (const [pId, qrs] of qrsByProductId.entries()) {
      if (!processedProductIds.has(pId)) {
        const sample = qrs[0];
        const model = sample.productModel || pId;
        if (processedModels.has(model.trim().toLowerCase())) {
          continue;
        }
        processedModels.add(model.trim().toLowerCase());

        let total = 0;
        let alloc = 0;
        let primaryQr: ProductQrCode | null = null;

        for (const qr of qrs) {
          const qTotal = qr.totalQuantity !== undefined && qr.totalQuantity > 0 ? qr.totalQuantity : 1;
          const qAlloc = qr.allocatedQuantity || 0;
          const qAvail = qr.availableQuantity !== undefined ? qr.availableQuantity : Math.max(0, qTotal - qAlloc);

          total += qTotal;
          alloc += qAlloc;

          if (!primaryQr) {
            primaryQr = qr;
          } else if (primaryQr.availableQuantity !== undefined && primaryQr.availableQuantity <= 0 && qAvail > 0) {
            primaryQr = qr;
          }
        }

        const avail = Math.max(0, total - alloc);
        const percent = total > 0 ? Math.min(100, Math.round((alloc / total) * 100)) : 0;
        const status = alloc === 0 ? 'UNALLOCATED' : avail === 0 ? 'ALLOCATED' : 'PARTIALLY_ALLOCATED';

        summaries.push({
          productId: pId,
          productName: sample.productName || model,
          productModel: model,
          category: 'CCTV Camera',
          commonQrId: primaryQr?.qrId,
          commonQrToken: primaryQr?.qrToken,
          commonQrDataUrl: primaryQr?.qrCodeDataUrl,
          primaryBatchId: primaryQr?.batchId,
          totalQuantity: total,
          allocatedQuantity: alloc,
          availableQuantity: avail,
          allocationPercentage: percent,
          status,
          batchCount: qrs.length,
          batches: qrs,
          lastGeneratedAt: primaryQr?.createdAt,
        });
      }
    }

    // Sort alphabetically by productModel
    summaries.sort((a, b) => (a.productModel || a.productName).localeCompare(b.productModel || b.productName));

    return summaries;
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchInventory();
  };

  const handleGenerateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!genProductId) {
      setGenerateError('Please select a product');
      return;
    }
    if (!genQuantity || genQuantity < 1) {
      setGenerateError('Please enter a valid batch quantity (at least 1 unit)');
      return;
    }

    setGenerating(true);
    setGenerateError(null);
    setGenerateSuccess(null);

    try {
      const res = await qrInventoryApi.generateQrs({
        productId: genProductId,
        quantity: genQuantity,
        batchNotes: genNotes.trim() || undefined,
      });

      if (res.data.success && res.data.data) {
        const newlyGenerated = res.data.data;
        const newBatch = newlyGenerated[0];
        setGenerateSuccess(`Successfully created Common Batch QR ${newBatch?.qrId || ''} with ${genQuantity} units!`);

        await fetchInventory();

        setTimeout(() => {
          setIsGenerateModalOpen(false);
          setGenNotes('');
          if (newBatch) {
            setStickerQr(newBatch);
          }
        }, 800);
      }
    } catch (err: any) {
      setGenerateError(err.response?.data?.message || 'Failed to generate Batch QR. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handleOpenGenerateForProduct = (productId: string) => {
    setGenProductId(productId);
    setGenerateError(null);
    setGenerateSuccess(null);
    setIsGenerateModalOpen(true);
  };

  const handleOpenStickerModal = (item: ProductInventorySummary) => {
    if (!item.commonQrId) {
      handleOpenGenerateForProduct(item.productId);
      return;
    }

    // Convert ProductInventorySummary into ProductQrCode for modal
    const qrObj: ProductQrCode = {
      qrId: item.commonQrId,
      qrToken: item.commonQrToken || '',
      productId: item.productId,
      productName: item.productName,
      productModel: item.productModel,
      qrCodeDataUrl: item.commonQrDataUrl || '',
      totalQuantity: item.totalQuantity,
      allocatedQuantity: item.allocatedQuantity,
      availableQuantity: item.availableQuantity,
      status: (item.status === 'NOT_GENERATED' ? 'UNALLOCATED' : item.status) as 'UNALLOCATED' | 'PARTIALLY_ALLOCATED' | 'ALLOCATED' | 'VOID',
      batchId: item.primaryBatchId,
      createdAt: item.lastGeneratedAt || new Date().toISOString(),
    };
    setStickerQr(qrObj);
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Export Consolidated CSV
  const handleExportConsolidatedCsv = () => {
    if (filteredInventoryList.length === 0) return;

    const headers = [
      'Product Model',
      'Product Name',
      'Category',
      'Common Batch QR ID',
      'Total Units',
      'Allocated Units',
      'Available Units',
      'Allocation %',
      'Status',
      'Batch Count'
    ];

    const rows = filteredInventoryList.map((item) => [
      `"${item.productModel || ''}"`,
      `"${item.productName || ''}"`,
      `"${item.category || ''}"`,
      `"${item.commonQrId || 'NOT_GENERATED'}"`,
      item.totalQuantity,
      item.allocatedQuantity,
      item.availableQuantity,
      `"${item.allocationPercentage}%"`,
      `"${item.status}"`,
      item.batchCount
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `GS_Vision_Product_QR_Inventory_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  // Unique categories for filter
  const categories = Array.from(
    new Set(inventoryList.map((p) => p.category).filter(Boolean))
  ) as string[];

  // Filtered inventory list
  const filteredInventoryList = inventoryList.filter((item) => {
    // Category filter
    if (selectedCategoryFilter !== 'ALL' && item.category !== selectedCategoryFilter) {
      return false;
    }

    // Search filter
    if (search.trim()) {
      const s = search.toLowerCase();
      const matchModel = item.productModel?.toLowerCase().includes(s);
      const matchName = item.productName?.toLowerCase().includes(s);
      const matchCategory = item.category?.toLowerCase().includes(s);
      const matchQr = item.commonQrId?.toLowerCase().includes(s);
      if (!matchModel && !matchName && !matchCategory && !matchQr) {
        return false;
      }
    }

    return true;
  });

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <QrCode className="w-6 h-6 text-blue-600" />
            Product Batch QR Inventory
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Consolidated Product-Wise Inventory. Each CCTV product type has one common batch QR identity. Warranty activates strictly upon dealer confirmation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportConsolidatedCsv}
            className="px-3.5 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> Export CSV
          </button>
          <button
            onClick={() => setIsScannerOpen(true)}
            className="px-3.5 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
          >
            <Camera className="w-4 h-4 text-blue-600" /> Scan QR
          </button>
          <button
            onClick={() => {
              setGenProductId(products[0]?.productId || '');
              setGenerateError(null);
              setGenerateSuccess(null);
              setIsGenerateModalOpen(true);
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-blue-500/20 cursor-pointer transition-all"
          >
            <Plus className="w-4 h-4" /> Create Batch QR
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Product Models</span>
            <p className="text-2xl font-black text-slate-900 mt-1">{stats.totalProductTypes}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Consolidated product types</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
            <Cctv className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Available in Stock</span>
            <p className="text-2xl font-black text-emerald-600 mt-1">{stats.totalAvailableUnits.toLocaleString()}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Physical cameras ready to allocate</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-600">Allocated Units</span>
            <p className="text-2xl font-black text-purple-600 mt-1">{stats.totalAllocatedUnits.toLocaleString()}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Units in active dealer circulation</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-600">
            <Boxes className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Stock Generated</span>
            <p className="text-2xl font-black text-slate-900 mt-1">{stats.totalUnitsGenerated.toLocaleString()}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Across all product models</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-600">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          {/* Search */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search by Product Model (e.g. GS3vs001), Product Name, or QR ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </form>

          {/* Category Filter */}
          {categories.length > 0 && (
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={selectedCategoryFilter}
                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="ALL">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Status Tabs */}
          <div className="flex items-center p-1 bg-slate-100 rounded-xl overflow-x-auto">
            {(
              [
                { id: 'ALL', label: 'All Products' },
                { id: 'UNALLOCATED', label: 'Unallocated' },
                { id: 'PARTIALLY_ALLOCATED', label: 'In Progress' },
                { id: 'ALLOCATED', label: 'Fully Allocated' },
                { id: 'NOT_GENERATED', label: 'No Stock' },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                onClick={() => setSelectedStatusFilter(st.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  selectedStatusFilter === st.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Product-Wise Consolidated Inventory Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-700 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Product Model / Name</th>
                <th className="py-3.5 px-4">Common Batch QR ID</th>
                <th className="py-3.5 px-4 text-center">Total Quantity</th>
                <th className="py-3.5 px-4 text-center">Allocated</th>
                <th className="py-3.5 px-4 text-center">Remaining</th>
                <th className="py-3.5 px-4 min-w-[160px]">Allocation Progress</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    Loading consolidated product inventory...
                  </td>
                </tr>
              ) : filteredInventoryList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No product types found matching current filters.
                  </td>
                </tr>
              ) : (
                filteredInventoryList.map((item) => {
                  const total = item.totalQuantity || 0;
                  const alloc = item.allocatedQuantity || 0;
                  const avail = item.availableQuantity || 0;
                  const percent = item.allocationPercentage || 0;

                  const statusConfig =
                    item.status === 'NOT_GENERATED' || total === 0
                      ? { label: 'No Stock', bg: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500' }
                      : avail === 0
                      ? { label: 'Fully Allocated', bg: 'bg-slate-100 text-slate-700 border-slate-300', dot: 'bg-slate-500' }
                      : alloc > 0
                      ? { label: 'In Progress', bg: 'bg-purple-100 text-purple-800 border-purple-300', dot: 'bg-purple-600' }
                      : { label: 'Unallocated', bg: 'bg-emerald-100 text-emerald-800 border-emerald-300', dot: 'bg-emerald-600' };

                  return (
                    <tr
                      key={item.productId}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      {/* Column 1: Product Model / Name */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 text-slate-600">
                            <Cctv className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-slate-900 text-xs">
                                {item.productModel}
                              </span>
                              {item.category && (
                                <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-medium">
                                  {item.category}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 line-clamp-1">{item.productName}</p>
                          </div>
                        </div>
                      </td>

                      {/* Column 2: Common Batch QR ID */}
                      <td className="py-3.5 px-4">
                        {item.commonQrId ? (
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-blue-600 text-xs">
                                {item.commonQrId}
                              </span>
                              <button
                                onClick={() => handleCopy(item.commonQrId!, item.commonQrId!)}
                                title="Copy QR ID"
                                className="p-1 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
                              >
                                {copiedId === item.commonQrId ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              {item.commonQrToken && (
                                <span className="text-[10px] text-slate-400 font-mono">
                                  Token: {item.commonQrToken.substring(0, 8)}...
                                </span>
                              )}
                              {item.batchCount > 1 && (
                                <span className="text-[9px] bg-blue-50 text-blue-700 border border-blue-200 px-1 py-0.2 rounded font-semibold">
                                  {item.batchCount} batches
                                </span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-slate-400">
                            <span className="text-xs italic">— No QR yet</span>
                          </div>
                        )}
                      </td>

                      {/* Column 3: Total Quantity */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="font-black text-slate-900 text-xs">
                          {total.toLocaleString()}
                        </span>
                        <span className="text-[10px] text-slate-400 block">units</span>
                      </td>

                      {/* Column 4: Allocated Quantity */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="font-bold text-purple-700 text-xs">
                          {alloc.toLocaleString()}
                        </span>
                        <span className="text-[10px] text-slate-400 block">allocated</span>
                      </td>

                      {/* Column 5: Available / Remaining Quantity */}
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`font-black text-xs ${
                            avail > 0 ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {avail.toLocaleString()}
                        </span>
                        <span className="text-[10px] text-slate-400 block">remaining</span>
                      </td>

                      {/* Column 6: Allocation Progress */}
                      <td className="py-3.5 px-4 min-w-[160px]">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="font-bold text-slate-700">
                              {percent}% Allocated
                            </span>
                            <span className="text-slate-400 font-medium">
                              {avail} units free
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                avail === 0
                                  ? 'bg-slate-400'
                                  : alloc > 0
                                  ? 'bg-gradient-to-r from-blue-500 to-purple-600'
                                  : 'bg-emerald-500'
                              }`}
                              style={{ width: `${total > 0 ? percent : 0}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Column 7: Status */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusConfig.bg}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot}`} />
                          {statusConfig.label}
                        </span>
                      </td>

                      {/* Column 8: Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {item.commonQrId ? (
                            <button
                              onClick={() => handleOpenStickerModal(item)}
                              title="View & Print Common Batch QR Sticker"
                              className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold flex items-center gap-1 border border-blue-200 cursor-pointer transition-colors"
                            >
                              <Printer className="w-3.5 h-3.5 text-blue-600" /> Sticker
                            </button>
                          ) : (
                            <button
                              onClick={() => handleOpenGenerateForProduct(item.productId)}
                              title="Generate Initial QR Batch for this product"
                              className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-semibold flex items-center gap-1 border border-emerald-200 cursor-pointer transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5 text-emerald-600" /> Gen QR
                            </button>
                          )}

                          <button
                            onClick={() => setSelectedDetailProduct(item)}
                            title="View Batch History & Allocation Details"
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Batches & History Detail Modal */}
      {selectedDetailProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-slate-900 text-base">
                    {selectedDetailProduct.productModel} — {selectedDetailProduct.productName}
                  </h3>
                  {selectedDetailProduct.category && (
                    <span className="text-[10px] bg-blue-50 text-blue-700 font-semibold px-2 py-0.5 rounded-full border border-blue-200">
                      {selectedDetailProduct.category}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Consolidated stock balance and batch history for this CCTV product model
                </p>
              </div>
              <button
                onClick={() => setSelectedDetailProduct(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5">
              {/* Quantities summary cards */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-500">Total Units</span>
                  <p className="text-xl font-black text-slate-900 mt-0.5">{selectedDetailProduct.totalQuantity}</p>
                </div>
                <div className="bg-purple-50 p-3.5 rounded-xl border border-purple-200">
                  <span className="text-[10px] font-bold uppercase text-purple-700">Allocated to Dealers</span>
                  <p className="text-xl font-black text-purple-700 mt-0.5">{selectedDetailProduct.allocatedQuantity}</p>
                </div>
                <div className="bg-emerald-50 p-3.5 rounded-xl border border-emerald-200">
                  <span className="text-[10px] font-bold uppercase text-emerald-700">Available in Stock</span>
                  <p className="text-xl font-black text-emerald-700 mt-0.5">{selectedDetailProduct.availableQuantity}</p>
                </div>
              </div>

              {/* Batches Table */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-blue-600" />
                    Generated Batches ({selectedDetailProduct.batches?.length || 0})
                  </h4>
                  <button
                    onClick={() => {
                      handleOpenGenerateForProduct(selectedDetailProduct.productId);
                      setSelectedDetailProduct(null);
                    }}
                    className="text-xs text-blue-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Another Batch
                  </button>
                </div>

                {(!selectedDetailProduct.batches || selectedDetailProduct.batches.length === 0) ? (
                  <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-200">
                    No QR batches generated yet for this product type. Click "+ Add Another Batch" above to create one.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 text-[10px] uppercase">
                        <tr>
                          <th className="py-2.5 px-3">Batch QR ID</th>
                          <th className="py-2.5 px-3">Batch ID / Date</th>
                          <th className="py-2.5 px-3 text-center">Total</th>
                          <th className="py-2.5 px-3 text-center">Allocated</th>
                          <th className="py-2.5 px-3 text-center">Remaining</th>
                          <th className="py-2.5 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedDetailProduct.batches.map((b) => (
                          <tr key={b.qrId} className="hover:bg-slate-50/70">
                            <td className="py-2.5 px-3">
                              <span className="font-mono font-bold text-slate-900">{b.qrId}</span>
                              {b.notes && <p className="text-[10px] text-slate-500 italic">{b.notes}</p>}
                            </td>
                            <td className="py-2.5 px-3">
                              <span className="font-mono text-[11px] text-slate-600">{b.batchId || '—'}</span>
                              <p className="text-[10px] text-slate-400">
                                {b.createdAt ? b.createdAt.split('T')[0] : '—'}
                              </p>
                            </td>
                            <td className="py-2.5 px-3 text-center font-bold text-slate-900">
                              {b.totalQuantity || 1}
                            </td>
                            <td className="py-2.5 px-3 text-center font-semibold text-purple-700">
                              {b.allocatedQuantity || 0}
                            </td>
                            <td className="py-2.5 px-3 text-center font-bold text-emerald-700">
                              {b.availableQuantity !== undefined ? b.availableQuantity : (b.totalQuantity || 1) - (b.allocatedQuantity || 0)}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <button
                                onClick={() => setStickerQr(b)}
                                className="px-2 py-1 bg-blue-50 text-blue-700 rounded font-semibold text-[11px] hover:bg-blue-100 cursor-pointer"
                              >
                                Print Sticker
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Link to Lot Management for Dealer Allocations */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                <div>
                  <h5 className="text-xs font-bold text-slate-800">Dealer Allocation History</h5>
                  <p className="text-[11px] text-slate-500">
                    View dealer distribution, invoices, and warranty records in Lot Management
                  </p>
                </div>
                <Link
                  to={`/admin/lots?productId=${selectedDetailProduct.productId}`}
                  className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg text-xs font-bold text-slate-700 flex items-center gap-1.5 shadow-sm"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-blue-600" /> View in Lots
                </Link>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end shrink-0 bg-slate-50">
              <button
                onClick={() => setSelectedDetailProduct(null)}
                className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Generate Common Batch QR Modal */}
      {isGenerateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <PackageCheck className="w-5 h-5 text-blue-600" /> Generate Product Batch QR
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Generates ONE common QR sticker for the entire batch of physical CCTV cameras
                </p>
              </div>
              <button
                onClick={() => setIsGenerateModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleGenerateSubmit} className="p-5 space-y-4">
              {/* Product Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Target Product Model <span className="text-rose-500">*</span>
                </label>
                <select
                  value={genProductId}
                  onChange={(e) => setGenProductId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  required
                >
                  <option value="" disabled>Select CCTV Product</option>
                  {products.map((p) => (
                    <option key={p.productId} value={p.productId}>
                      {p.modelNumber} — {p.name} ({p.category})
                    </option>
                  ))}
                </select>
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Total Batch Quantity (Physical Units) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="10000"
                  value={genQuantity}
                  onChange={(e) => setGenQuantity(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                  {[10, 25, 50, 100, 250, 500, 1000].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setGenQuantity(num)}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer ${
                        genQuantity === num
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {num} Units
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Batch Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Batch Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Carton Run #4, Factory Batch A-12"
                  value={genNotes}
                  onChange={(e) => setGenNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Business Rule Notice */}
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-start gap-2.5 text-xs text-blue-900">
                <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Lot-wise Common QR Rules:</p>
                  <ul className="list-disc list-inside text-[11px] mt-1 space-y-0.5 text-blue-800">
                    <li>Creates <strong>1 unique Batch QR code</strong> for all {genQuantity} cameras.</li>
                    <li>Status starts as <strong>UNALLOCATED</strong> (Available: {genQuantity}, Allocated: 0).</li>
                    <li>Warranty does <strong>NOT</strong> start during QR generation.</li>
                    <li>Warranty starts strictly when allocated to a dealer.</li>
                  </ul>
                </div>
              </div>

              {generateError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold">
                  {generateError}
                </div>
              )}

              {generateSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold">
                  {generateSuccess}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsGenerateModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={generating}
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm shadow-blue-500/20 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                >
                  {generating ? 'Creating Batch QR...' : `Generate Batch QR (${genQuantity} Units)`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Single Sticker Modal */}
      {stickerQr && (
        <ProductQrStickerModal qrCode={stickerQr} onClose={() => setStickerQr(null)} />
      )}

      {/* Batch Print Modal */}
      {batchPrintList && (
        <ProductQrBatchPrintModal
          qrCodes={batchPrintList}
          onClose={() => setBatchPrintList(null)}
        />
      )}

      {/* Camera QR Scanner Modal */}
      <QrScannerModal isOpen={isScannerOpen} onClose={() => setIsScannerOpen(false)} />
    </div>
  );
};
