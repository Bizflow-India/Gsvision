import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search, Filter, SlidersHorizontal, X, Shield, RefreshCw,
  ChevronRight, ArrowUpDown
} from 'lucide-react';
import ProductCard from '../components/products/ProductCard';
import { useWebsite } from '../context/WebsiteContext';
import api from '../services/api';

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useWebsite();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  // Filter states
  const activeCategory = searchParams.get('category') || '';
  const searchQuery = searchParams.get('search') || '';
  const sortBy = searchParams.get('sort') || 'newest';
  const featuredOnly = searchParams.get('featured') === 'true';

  const [searchInput, setSearchInput] = useState(searchQuery);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  useEffect(() => {
    setSearchInput(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      try {
        const query = new URLSearchParams();
        if (activeCategory) query.set('category', activeCategory);
        if (searchQuery) query.set('search', searchQuery);
        if (sortBy) query.set('sort', sortBy);
        if (featuredOnly) query.set('featured', 'true');
        query.set('limit', '12');
        query.set('page', searchParams.get('page') || '1');

        const res = await api.get(`/products?${query.toString()}`);
        if (res.data.success) {
          setProducts(res.data.products);
          setPagination(res.data.pagination);
        }
      } catch (err) {
        console.error('Failed to load products:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeCategory, searchQuery, sortBy, featuredOnly, searchParams.get('page')]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    next.set('page', '1');
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateFilter('search', searchInput.trim());
  };

  const clearAllFilters = () => {
    setSearchParams({});
    setSearchInput('');
  };

  const selectedCategoryObj = categories.find(c => c.slug === activeCategory);

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-slate-500 mb-6">
          <Link to="/" className="hover:text-slate-800">Home</Link>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <Link to="/products" className="hover:text-slate-800">Products</Link>
          {selectedCategoryObj && (
            <>
              <ChevronRight className="w-3 h-3 text-slate-400" />
              <span className="font-semibold text-slate-800">{selectedCategoryObj.name}</span>
            </>
          )}
        </nav>

        {/* Page Title & Search Bar */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 mb-8 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0B192C]">
                {selectedCategoryObj ? selectedCategoryObj.name : 'All Products & Accessories'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {selectedCategoryObj
                  ? selectedCategoryObj.description
                  : 'Comprehensive catalogue of HD surveillance cameras, pure copper SMPS, smart PoE switches, and accessories.'}
              </p>
            </div>

            {/* Search Input */}
            <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search camera model, specs..."
                className="w-full text-xs sm:text-sm pl-9 pr-9 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    updateFilter('search', '');
                  }}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </form>
          </div>

          {/* Active Filter Badges */}
          {(activeCategory || searchQuery || featuredOnly) && (
            <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-slate-100 text-xs">
              <span className="font-semibold text-slate-500">Active Filters:</span>

              {activeCategory && (
                <span className="inline-flex items-center gap-1.5 bg-sky-50 text-sky-700 px-2.5 py-1 rounded-lg border border-sky-200">
                  <span>Category: {selectedCategoryObj?.name || activeCategory}</span>
                  <button onClick={() => updateFilter('category', '')} className="hover:text-sky-950">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              )}

              {searchQuery && (
                <span className="inline-flex items-center gap-1.5 bg-sky-50 text-sky-700 px-2.5 py-1 rounded-lg border border-sky-200">
                  <span>Search: "{searchQuery}"</span>
                  <button onClick={() => updateFilter('search', '')} className="hover:text-sky-950">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              )}

              {featuredOnly && (
                <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-700 px-2.5 py-1 rounded-lg border border-amber-200">
                  <span>Featured Only</span>
                  <button onClick={() => updateFilter('featured', '')} className="hover:text-amber-950">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              )}

              <button
                onClick={clearAllFilters}
                className="text-xs text-rose-600 hover:underline font-semibold ml-2 cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          )}
        </div>

        {/* Content Layout: Sidebar + Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Desktop Filter Sidebar */}
          <div className="hidden lg:block space-y-6">
            {/* Category Filter */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center justify-between">
                <span>Categories</span>
                <span className="text-xs font-normal text-slate-400">({categories.length})</span>
              </h3>

              <div className="space-y-1">
                <button
                  onClick={() => updateFilter('category', '')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors ${
                    !activeCategory
                      ? 'bg-[#0B192C] text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>All Categories</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>

                {categories.map((cat) => {
                  const isSelected = cat.slug === activeCategory;
                  return (
                    <button
                      key={cat.id || cat.slug}
                      onClick={() => updateFilter('category', cat.slug)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors ${
                        isSelected
                          ? 'bg-sky-600 text-white shadow-xs'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate pr-2">{cat.name}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${isSelected ? 'bg-sky-700 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        {cat._count?.products || 0}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Filters */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Product Options
              </h3>

              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featuredOnly}
                  onChange={(e) => updateFilter('featured', e.target.checked ? 'true' : '')}
                  className="rounded-sm border-slate-300 text-sky-600 focus:ring-sky-500 w-4 h-4"
                />
                <span>Featured Products Only</span>
              </label>
            </div>
          </div>

          {/* Main Product Grid Column */}
          <div className="lg:col-span-3 space-y-6">
            {/* Sorting & Results Header */}
            <div className="flex items-center justify-between bg-white px-5 py-3.5 rounded-xl border border-slate-200 text-xs text-slate-600">
              <div className="font-semibold">
                Showing <span className="text-slate-900 font-bold">{products.length}</span> of {pagination.total} security products
              </div>

              {/* Mobile Filter Button */}
              <button
                onClick={() => setMobileFilterOpen(true)}
                className="lg:hidden flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 rounded-lg text-slate-700 font-bold"
              >
                <Filter className="w-3.5 h-3.5" />
                <span>Filters</span>
              </button>

              {/* Sort By Dropdown */}
              <div className="hidden sm:flex items-center gap-2">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-slate-500">Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e) => updateFilter('sort', e.target.value)}
                  className="bg-transparent font-semibold text-slate-900 focus:outline-hidden cursor-pointer"
                >
                  <option value="newest">Newest First</option>
                  <option value="model">Model Number (A-Z)</option>
                  <option value="name_asc">Name (A-Z)</option>
                  <option value="name_desc">Name (Z-A)</option>
                </select>
              </div>
            </div>

            {/* Grid */}
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="bg-white rounded-2xl border border-slate-200 h-88 animate-pulse p-4 space-y-3">
                    <div className="bg-slate-200 rounded-xl h-44 w-full" />
                    <div className="bg-slate-200 h-4 rounded-md w-3/4" />
                    <div className="bg-slate-200 h-3 rounded-md w-1/2" />
                  </div>
                ))}
              </div>
            ) : products.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4">
                <Shield className="w-12 h-12 text-slate-300 mx-auto" />
                <h3 className="text-lg font-bold text-slate-800">No Security Products Matched</h3>
                <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
                  Try clearing your search keyword or selected category filter to view the entire GS Vision catalogue.
                </p>
                <button
                  onClick={clearAllFilters}
                  className="px-5 py-2.5 bg-[#0B192C] text-white rounded-xl text-xs font-bold hover:bg-sky-900 transition-colors cursor-pointer"
                >
                  Reset All Filters
                </button>
              </div>
            )}

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-6">
                {[...Array(pagination.pages)].map((_, idx) => {
                  const pNum = idx + 1;
                  const isCurrent = pagination.page === pNum;
                  return (
                    <button
                      key={pNum}
                      onClick={() => updateFilter('page', String(pNum))}
                      className={`w-9 h-9 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#0B192C] text-white shadow-md'
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {pNum}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/60" onClick={() => setMobileFilterOpen(false)} />
          <div className="relative w-full max-w-xs bg-white h-full p-6 overflow-y-auto space-y-6">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-900">Filter Products</h3>
              <button onClick={() => setMobileFilterOpen(false)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase text-slate-400">Categories</h4>
              <button
                onClick={() => {
                  updateFilter('category', '');
                  setMobileFilterOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold ${
                  !activeCategory ? 'bg-[#0B192C] text-white' : 'text-slate-700'
                }`}
              >
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id || cat.slug}
                  onClick={() => {
                    updateFilter('category', cat.slug);
                    setMobileFilterOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold ${
                    cat.slug === activeCategory ? 'bg-sky-600 text-white' : 'text-slate-700'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
