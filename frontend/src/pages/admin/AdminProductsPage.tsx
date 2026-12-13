import React, { useEffect, useState } from 'react';
import { adminApi } from '../../services/api';
import { Product } from '../../types';
import {
  Cctv,
  PlusCircle,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Tag,
  Shield,
  Layers,
  Printer,
  X
} from 'lucide-react';
import { ProductLabelPrintModal } from '../../components/product/ProductLabelPrintModal';

export const AdminProductsPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [labelModalProduct, setLabelModalProduct] = useState<Product | null>(null);
  const [justCreatedLabel, setJustCreatedLabel] = useState(false);

  const categories = [
    'IP Camera',
    'Dome Camera',
    'Bullet Camera',
    'PTZ Camera',
    'DVR',
    'NVR',
    'XVR',
    'Hard Disk',
    'Power Supply',
    'Accessories',
    'Other CCTV Products'
  ];

  const [formData, setFormData] = useState({
    name: '',
    category: 'IP Camera',
    modelNumber: '',
    description: '',
    defaultWarrantyYears: 1,
    imageUrl: '',
    specResolution: '4K (8MP)',
    specLens: '3.6mm',
    specNightVision: 'White Light Distance : 20mtr',
    specPower: '12V 160mA,2W MAX',
  });

  useEffect(() => {
    fetchProducts();
  }, [categoryFilter]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getProducts(categoryFilter, undefined, search);
      if (res.data.success) {
        setProducts(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load products', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      const payload = {
        name: formData.name,
        category: formData.category,
        modelNumber: formData.modelNumber,
        description: formData.description,
        defaultWarrantyYears: Number(formData.defaultWarrantyYears),
        imageUrl: formData.imageUrl,
        specifications: {
          Resolution: formData.specResolution,
          Lens: formData.specLens,
          NightVision: formData.specNightVision,
          Power: formData.specPower,
        },
      };

      const res = await adminApi.createProduct(payload);
      const createdProduct: Product = res.data?.data || {
        productId: `prod-${Date.now()}`,
        productCode: '',
        ...payload,
        active: true,
        createdAt: new Date().toISOString(),
      };
      setIsAddModalOpen(false);
      setFormData({
        name: '',
        category: 'IP Camera',
        modelNumber: '',
        description: '',
        defaultWarrantyYears: 1,
        imageUrl: '',
        specResolution: '4K (8MP)',
        specLens: '3.6mm',
        specNightVision: 'White Light Distance : 20mtr',
        specPower: '12V 160mA,2W MAX',
      });
      fetchProducts();
      setJustCreatedLabel(true);
      setLabelModalProduct(createdProduct);
    } catch (err: any) {
      setFormError(err.response?.data?.message || err.message || 'Failed to create product');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (productId: string, currentActive: boolean) => {
    try {
      await adminApi.toggleProductStatus(productId, !currentActive);
      fetchProducts();
    } catch (err: any) {
      alert('Failed to change product status: ' + err.message);
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Cctv className="w-6 h-6 text-blue-600" />
            CCTV Product Catalog
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Maintain CCTV models, specifications, categories, and warranty terms
          </p>
        </div>
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm shadow-blue-500/20"
        >
          <PlusCircle className="w-4 h-4" /> Add CCTV Product
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchProducts();
          }}
          className="flex-1 flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search by product name, model number, code..."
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
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-full py-16 text-center text-xs text-slate-400">Loading CCTV catalog...</div>
        ) : products.length > 0 ? (
          products.map((product) => (
            <div
              key={product.productId}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                    {product.productCode}
                  </span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      product.active
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {product.active ? 'ACTIVE' : 'INACTIVE'}
                  </span>
                </div>

                <h3 className="font-black text-sm text-slate-900 line-clamp-1">{product.name}</h3>
                <p className="font-mono text-xs text-slate-500 mt-0.5">{product.modelNumber}</p>

                <div className="mt-3 flex items-center gap-2 text-xs text-slate-600">
                  <Tag className="w-3.5 h-3.5 text-slate-400" />
                  <span className="bg-slate-100 px-2 py-0.5 rounded text-[11px] font-semibold">
                    {product.category}
                  </span>
                </div>

                {product.description && (
                  <p className="mt-2 text-xs text-slate-600 line-clamp-2">{product.description}</p>
                )}

                {product.specifications && Object.keys(product.specifications).length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 gap-1.5 text-[11px]">
                    {Object.entries(product.specifications).slice(0, 4).map(([k, v]) => (
                      <div key={k} className="text-slate-500 truncate">
                        <strong className="text-slate-700">{k}:</strong> {v}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="text-[11px] text-slate-500">
                  Default Warranty: <strong className="text-slate-900">{product.defaultWarrantyYears} Yr</strong>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setJustCreatedLabel(false);
                      setLabelModalProduct(product);
                    }}
                    className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 inline-flex items-center gap-1"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Label
                  </button>
                  <button
                    onClick={() => handleToggleStatus(product.productId, product.active)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-lg ${
                      product.active
                        ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                        : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                    }`}
                  >
                    {product.active ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full py-16 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200">
            No products found. Click "Add CCTV Product" to register new cameras and equipment.
          </div>
        )}
      </div>

      {/* Add Product Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative my-8">
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-black text-slate-900 mb-1">Add CCTV Equipment</h3>
            <p className="text-xs text-slate-500 mb-4">Register a new CCTV product or accessory model</p>

            {formError && (
              <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateProduct} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Product Title *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. GS 4K Color Night Vision Dome IP Camera"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Model Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.modelNumber}
                    onChange={(e) => setFormData({ ...formData, modelNumber: e.target.value })}
                    placeholder="e.g. GS-D4K-PRO"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Product specs, casing grade, sensor type..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Resolution</label>
                  <input
                    type="text"
                    value={formData.specResolution}
                    onChange={(e) => setFormData({ ...formData, specResolution: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Lens</label>
                  <input
                    type="text"
                    value={formData.specLens}
                    onChange={(e) => setFormData({ ...formData, specLens: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Light / Night Vision</label>
                  <input
                    type="text"
                    value={formData.specNightVision}
                    onChange={(e) => setFormData({ ...formData, specNightVision: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Power Rating</label>
                  <input
                    type="text"
                    value={formData.specPower}
                    onChange={(e) => setFormData({ ...formData, specPower: e.target.value })}
                    placeholder="12V 160mA,2W MAX"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Default Warranty Duration</label>
                <select
                  value={formData.defaultWarrantyYears}
                  onChange={(e) => setFormData({ ...formData, defaultWarrantyYears: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value={1}>1 Year Standard Warranty</option>
                  <option value={2}>2 Years Extended Warranty</option>
                  <option value={3}>3 Years Comprehensive Warranty</option>
                </select>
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
                  {submitting ? 'Saving...' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Label Print Modal */}
      <ProductLabelPrintModal
        product={labelModalProduct}
        isOpen={Boolean(labelModalProduct)}
        justCreated={justCreatedLabel}
        onClose={() => setLabelModalProduct(null)}
      />
    </div>
  );
};
