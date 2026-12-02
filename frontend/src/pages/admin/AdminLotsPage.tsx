import React, { useEffect, useState } from 'react';
import { adminApi } from '../../services/api';
import { Dealer, Lot, Product } from '../../types';
import { StatusBadge } from '../../components/common/Badge';
import { LotStickerPrint } from '../../components/qr/LotStickerPrint';
import { LotAllocationModal } from '../../components/lot/LotAllocationModal';
import {
  Boxes,
  PlusCircle,
  Search,
  Filter,
  QrCode,
  Calendar,
  AlertTriangle,
  Download,
  Printer,
  FileSpreadsheet,
  X,
  Info,
  CheckCircle2
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

export const AdminLotsPage: React.FC = () => {
  const [lots, setLots] = useState<Lot[]>([]);
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [dealerFilter, setDealerFilter] = useState('ALL');
  const [productFilter, setProductFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals
  const [searchParams, setSearchParams] = useSearchParams();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedLotForSticker, setSelectedLotForSticker] = useState<Lot | null>(null);
  const [voidModalLot, setVoidModalLot] = useState<Lot | null>(null);
  const [voidReason, setVoidReason] = useState('');

  useEffect(() => {
    if (searchParams.get('create') === 'true') {
      setIsCreateModalOpen(true);
    }
    loadData();
  }, [searchParams]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [lotsRes, dealersRes, productsRes] = await Promise.all([
        adminApi.getLots(
          search.trim() || undefined,
          dealerFilter === 'ALL' ? undefined : dealerFilter,
          productFilter === 'ALL' ? undefined : productFilter,
          statusFilter === 'ALL' ? undefined : statusFilter
        ),
        adminApi.getDealers(undefined, 'ACTIVE'),
        adminApi.getProducts(undefined, true),
      ]);
      setLots(lotsRes.data.data || []);
      setDealers(dealersRes.data.data || []);
      setProducts(productsRes.data.data || []);
    } catch (err) {
      console.error('Failed to load lots or master data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    adminApi.getLots(
      search.trim() || undefined,
      dealerFilter === 'ALL' ? undefined : dealerFilter,
      productFilter === 'ALL' ? undefined : productFilter,
      statusFilter === 'ALL' ? undefined : statusFilter
    ).then((res) => {
      setLots(res.data.data || []);
    });
  };

  const handleVoidLot = async () => {
    if (!voidModalLot || !voidReason.trim()) return;
    try {
      await adminApi.voidLot(voidModalLot.lotId, voidReason.trim());
      setVoidModalLot(null);
      setVoidReason('');
      loadData();
    } catch (err: any) {
      alert('Failed to void warranty: ' + err.message);
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Boxes className="w-6 h-6 text-blue-600" />
            Dealer Lot Management & Allocation
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Allocate bulk CCTV product lots by scanning physical product QR codes & activating warranty terms
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => adminApi.exportLotsCsv()}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export Lots CSV
          </button>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm shadow-blue-500/20"
          >
            <PlusCircle className="w-4 h-4" /> Scan & Allocate Lot
          </button>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row gap-3">
        <form onSubmit={handleFilterSubmit} className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search lot number, invoice number, product, dealer name..."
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

        <div className="flex flex-wrap items-center gap-2">
          {/* Dealer Filter */}
          <select
            value={dealerFilter}
            onChange={(e) => {
              setDealerFilter(e.target.value);
              setTimeout(loadData, 50);
            }}
            className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
          >
            <option value="ALL">All Dealers</option>
            {dealers.map((d) => (
              <option key={d.dealerId} value={d.dealerId}>
                {d.companyName}
              </option>
            ))}
          </select>

          {/* Warranty Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setTimeout(loadData, 50);
            }}
            className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
          >
            <option value="ALL">All Warranty Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="EXPIRING_SOON">Expiring Soon</option>
            <option value="EXPIRED">Expired</option>
            <option value="VOID">Void</option>
          </select>
        </div>
      </div>

      {/* Lots Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-4">Lot Number</th>
                <th className="py-3.5 px-4">Product Details</th>
                <th className="py-3.5 px-4">Dealer</th>
                <th className="py-3.5 px-4 text-center">Lot Quantity</th>
                <th className="py-3.5 px-4">Sale Date</th>
                <th className="py-3.5 px-4">Warranty Term</th>
                <th className="py-3.5 px-4">Expiry Date</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-slate-400 text-xs">
                    Loading CCTV lots...
                  </td>
                </tr>
              ) : lots.length > 0 ? (
                lots.map((lot) => (
                  <tr key={lot.lotId} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-slate-900 text-sm">{lot.lotNumber}</div>
                      {lot.batchQrId && (
                        <span className="font-mono text-[10px] text-blue-600 font-semibold block">Batch: {lot.batchQrId}</span>
                      )}
                      {lot.invoiceNumber && (
                        <span className="font-mono text-[10px] text-slate-400 block">Inv: {lot.invoiceNumber}</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 text-xs">{lot.productName}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{lot.productModel}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-800 font-medium max-w-[160px] truncate">
                      {lot.dealerName}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-black text-blue-700 text-sm">
                      {lot.quantity}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-700">{lot.saleDate}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">
                      {lot.warrantyDurationYears} Year{lot.warrantyDurationYears > 1 ? 's' : ''}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {lot.warrantyExpiryDate}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={lot.warrantyStatus} />
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => setSelectedLotForSticker(lot)}
                        className="px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-bold inline-flex items-center gap-1 shadow-sm"
                        title="View & Print Box Sticker"
                      >
                        <QrCode className="w-3.5 h-3.5" /> Sticker
                      </button>
                      {lot.warrantyStatus !== 'VOID' && (
                        <button
                          onClick={() => setVoidModalLot(lot)}
                          className="px-2 py-1 bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-600 rounded-lg text-xs font-semibold"
                          title="Void Warranty"
                        >
                          Void
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-slate-400 text-xs">
                    No lots found matching your filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Scan-based Lot Allocation Modal */}
      <LotAllocationModal
        isOpen={isCreateModalOpen}
        dealers={dealers}
        products={products}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={(createdLot) => {
          loadData();
          setSelectedLotForSticker(createdLot);
        }}
      />

      {/* Lot Sticker Modal */}
      {selectedLotForSticker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative my-8">
            <button
              onClick={() => setSelectedLotForSticker(null)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-black text-slate-900 mb-1">Lot Box QR Sticker</h3>
            <p className="text-xs text-slate-500 mb-4">Print or download sticker for physical carton / box attachment</p>
            <LotStickerPrint lot={selectedLotForSticker} onClose={() => setSelectedLotForSticker(null)} />
          </div>
        </div>
      )}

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
              Are you sure you want to void the warranty for Lot{' '}
              <strong className="font-mono">{voidModalLot.lotNumber}</strong>?
            </p>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Reason for Voiding *</label>
              <textarea
                rows={3}
                required
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="e.g. Contract breach, payment cancellation, or unauthorized tamper..."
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
                Confirm Void
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
