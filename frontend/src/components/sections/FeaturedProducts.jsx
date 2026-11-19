import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Shield } from 'lucide-react';
import ProductCard from '../products/ProductCard';
import api from '../../services/api';

export default function FeaturedProducts() {
  const [products, setProducts] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadFeatured() {
      setLoading(true);
      try {
        const res = await api.get('/products?featured=true&limit=8');
        if (res.data.success) {
          setProducts(res.data.products);
        }
      } catch (err) {
        console.error('Failed to load featured products:', err);
      } finally {
        setLoading(false);
      }
    }
    loadFeatured();
  }, []);

  const filterTabs = [
    { id: 'all', label: 'All Featured' },
    { id: 'bullet-cameras', label: 'HD Bullet' },
    { id: 'dome-cameras', label: 'HD Dome' },
    { id: 'solar-ptz-cameras', label: 'Solar 4G' },
    { id: 'power-supplies', label: 'CCTV SMPS' },
    { id: 'poe-switches', label: 'PoE Switches' }
  ];

  const filteredProducts = activeTab === 'all'
    ? products
    : products.filter(p => p.category?.slug === activeTab);

  return (
    <section className="py-16 bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-600 mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Engineered For Reliability</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B192C]">
              Featured Security Hardware
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-xl">
              High resolution surveillance cameras and power infrastructure tested for demanding 24/7 commercial applications.
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#0B192C] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-slate-100 rounded-2xl h-80 animate-pulse" />
            ))}
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-slate-50 rounded-2xl border border-slate-200 p-8">
            <Shield className="w-10 h-10 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">No products found in this category.</p>
            <Link to="/products" className="text-xs text-sky-600 font-bold hover:underline mt-2 inline-block">
              Browse full catalogue →
            </Link>
          </div>
        )}

        {/* Bottom CTA */}
        <div className="mt-12 text-center">
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#0B192C] hover:bg-sky-800 text-white font-bold text-sm rounded-xl shadow-md transition-all group"
          >
            <span>Explore All 200+ CCTV Products & Accessories</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </section>
  );
}
