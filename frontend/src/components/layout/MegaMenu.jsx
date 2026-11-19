import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield, Eye, Sun, Zap, Network, Box, Cable, Server,
  ArrowRight, CheckCircle2, FileText, ChevronRight
} from 'lucide-react';
import SafeImage from '../common/SafeImage';

const iconMap = {
  'bullet-cameras': Shield,
  'dome-cameras': Eye,
  'solar-ptz-cameras': Sun,
  'power-supplies': Zap,
  'poe-switches': Network,
  'junction-boxes': Box,
  'connectors-cables': Cable,
  'recorders-racks': Server,
};

export default function MegaMenu({ categories = [], onClose, onMouseEnter, onMouseLeave }) {
  const [activeCategorySlug, setActiveCategorySlug] = useState(
    categories.length > 0 ? categories[0].slug : 'bullet-cameras'
  );

  const activeCategory = categories.find(c => c.slug === activeCategorySlug) || categories[0];

  return (
    <div
      className="absolute top-full left-0 right-0 w-full bg-white text-slate-800 shadow-2xl border-b border-slate-200 z-[9999] animate-in fade-in slide-in-from-top-1 duration-150"
      style={{
        backgroundColor: '#FFFFFF',
        position: 'absolute',
        top: '100%',
        left: 0,
        right: 0,
        width: '100%',
        zIndex: 9999,
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.18), 0 10px 20px -5px rgba(0, 0, 0, 0.08)'
      }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave || onClose}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-12 gap-6 min-h-[380px]">
          {/* Column 1: Category list with icons */}
          <div className="col-span-4 border-r border-slate-100 pr-4 space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 px-3 pb-2">
              Product Categories
            </div>
            {categories.map((cat) => {
              const Icon = iconMap[cat.slug] || Shield;
              const isActive = cat.slug === activeCategorySlug;

              return (
                <button
                  key={cat.id || cat.slug}
                  onMouseEnter={() => setActiveCategorySlug(cat.slug)}
                  onClick={() => {
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all text-left ${
                    isActive
                      ? 'bg-sky-50 text-sky-700 shadow-xs border border-sky-100'
                      : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        isActive ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span>{cat.name}</span>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 transition-transform ${
                      isActive ? 'text-sky-600 translate-x-1' : 'text-slate-300'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Column 2 & 3: Active Category Details & Featured Visual Card */}
          <div className="col-span-8 pl-2 flex flex-col justify-between">
            {activeCategory && (
              <div className="space-y-4">
                <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h4 className="text-xl font-bold text-[#0B192C]">{activeCategory.name}</h4>
                    <p className="text-xs text-slate-500 mt-1 max-w-xl">
                      {activeCategory.description || 'Enterprise grade surveillance hardware with universal compatibility.'}
                    </p>
                  </div>
                  <Link
                    to={`/products?category=${activeCategory.slug}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:text-sky-800 bg-sky-50 hover:bg-sky-100 px-3 py-1.5 rounded-lg transition-colors shrink-0"
                  >
                    <span>View All {activeCategory.name}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-1">
                  {/* Category Highlights */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2.5">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Engineering Advantages
                    </h5>
                    <ul className="text-xs space-y-2 text-slate-700 font-medium">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Universal All DVR Compatibility (TVI / AHD / CVI / CVBS)</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>High-fidelity embedded audio microphone recording</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>100% Pure Copper Coils and High Thermal Dissipation</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>2-Year Comprehensive Direct Replacement Warranty</span>
                      </li>
                    </ul>
                  </div>

                  {/* Featured Category Card - Crisp solid light card matching white dropdown */}
                  <div className="bg-gradient-to-b from-sky-50/50 to-slate-50/70 text-slate-800 p-4 rounded-xl border border-sky-100 flex flex-col justify-between relative overflow-hidden group shadow-xs">
                    <div className="relative z-10 space-y-2">
                      <span className="bg-sky-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider shadow-xs">
                        Top Seller
                      </span>
                      <h5 className="font-bold text-base leading-snug text-[#0B192C]">
                        {activeCategory.name} Range
                      </h5>
                      <p className="text-xs text-slate-600 line-clamp-2">
                        Available in bulk wholesale quantities with Zero Minimum Order Quantity (No MOQ).
                      </p>
                    </div>

                    <div className="pt-4 flex items-center justify-between relative z-10">
                      <Link
                        to={`/products?category=${activeCategory.slug}`}
                        onClick={onClose}
                        className="text-xs font-bold text-white bg-[#0B192C] hover:bg-sky-700 px-3.5 py-1.5 rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
                      >
                        <span>Explore Range</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <div className="w-16 h-16 bg-white rounded-lg p-1.5 border border-slate-200/80 shadow-xs flex items-center justify-center shrink-0">
                        <SafeImage
                          src={activeCategory.imageUrl}
                          alt={activeCategory.name}
                          type="category"
                          className="w-full h-full object-contain filter drop-shadow-xs group-hover:scale-110 transition-transform duration-300"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Bar inside Mega Menu */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <div className="flex items-center gap-4">
                <span className="font-semibold text-slate-700">Need Custom Security Consulting?</span>
                <span>Call our technical desk at +91 83082 09470</span>
              </div>
              <Link
                to="/products"
                onClick={onClose}
                className="font-bold text-sky-600 hover:text-sky-800 flex items-center gap-1"
              >
                <span>Browse Full 200+ Products Catalog</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
