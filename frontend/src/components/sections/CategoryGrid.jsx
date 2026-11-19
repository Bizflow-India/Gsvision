import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Shield, Eye, Sun, Zap, Network, Box, Cable, Server } from 'lucide-react';
import { useWebsite } from '../../context/WebsiteContext';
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

export default function CategoryGrid() {
  const { categories } = useWebsite();

  return (
    <section className="py-16 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-sky-600 mb-1">
              Surveillance Hardware
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B192C]">
              Explore Security Categories
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-xl">
              From HD color bullet cameras and solar 4G standalone units to pure copper power supplies, PoE switches, and racks.
            </p>
          </div>

          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-sky-600 hover:text-sky-800 transition-colors"
          >
            <span>View All Products</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {categories.map((cat) => {
            const Icon = iconMap[cat.slug] || Shield;
            const productCount = cat._count?.products || 0;

            return (
              <Link
                key={cat.id || cat.slug}
                to={`/products?category=${cat.slug}`}
                className="group bg-white rounded-2xl border border-slate-200 hover:border-sky-400 hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden"
              >
                {/* Category Image Header Container */}
                <div className="relative h-44 w-full bg-slate-100 flex items-center justify-center p-4 overflow-hidden border-b border-slate-100">
                  <span className="absolute top-3 right-3 text-[10px] font-bold text-slate-600 bg-white/90 backdrop-blur-xs px-2.5 py-0.5 rounded-full shadow-xs z-10">
                    {productCount > 0 ? `${productCount} Models` : 'Active'}
                  </span>

                  <div className="w-full h-full flex items-center justify-center">
                    <SafeImage
                      src={cat.imageUrl}
                      alt={cat.name}
                      type="category"
                      className="max-h-full max-w-full object-contain group-hover:scale-108 transition-transform duration-300 filter drop-shadow-md"
                    />
                  </div>
                </div>

                {/* Category Info */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-7 h-7 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        GS Vision Range
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 group-hover:text-sky-600 text-sm sm:text-base transition-colors leading-snug">
                      {cat.name}
                    </h3>

                    <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                      {cat.description || 'Enterprise surveillance product range.'}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-sky-600">
                    <span className="group-hover:translate-x-1 transition-transform flex items-center gap-1">
                      <span>Explore Range</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-[11px] text-slate-400 font-normal">
                      Zero MOQ
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
