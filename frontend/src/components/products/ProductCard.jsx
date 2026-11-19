import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Eye, PhoneCall } from 'lucide-react';
import { useWebsite } from '../../context/WebsiteContext';
import SafeImage from '../common/SafeImage';

export default function ProductCard({ product }) {
  const { openEnquiryModal } = useWebsite();

  if (!product) return null;

  const topSpecs = (product.specifications || []).slice(0, 3);

  return (
    <div className="group bg-white rounded-2xl border border-slate-200 hover:border-sky-400 hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden">
      {/* Top Media Container */}
      <div className="relative bg-slate-50/70 p-6 flex items-center justify-center h-52 border-b border-slate-100 overflow-hidden">
        {/* Model Badge */}
        <span className="absolute top-3 left-3 bg-[#0B192C] text-white text-[11px] font-mono font-bold px-2.5 py-1 rounded-md shadow-xs z-10">
          {product.modelNumber}
        </span>

        {/* Stock / Feature Tag */}
        {product.isFeatured && (
          <span className="absolute top-3 right-3 bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider z-10">
            Featured
          </span>
        )}

        {/* Product Image */}
        <Link to={`/products/${product.slug}`} className="w-full h-full flex items-center justify-center">
          <SafeImage
            src={product.mainImage}
            alt={product.name}
            type="product"
            className="max-h-full max-w-full object-contain group-hover:scale-108 transition-transform duration-300 filter drop-shadow-md"
          />
        </Link>
      </div>

      {/* Product Details */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Category Label */}
          <div className="text-[11px] font-bold uppercase tracking-wider text-sky-600 mb-1">
            {product.category?.name || 'CCTV & Security'}
          </div>

          {/* Product Title */}
          <Link
            to={`/products/${product.slug}`}
            className="font-bold text-slate-900 group-hover:text-sky-600 transition-colors text-sm sm:text-base line-clamp-2 leading-snug"
            title={product.name}
          >
            {product.name}
          </Link>

          {/* Short description */}
          <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
            {product.shortDescription || 'Enterprise CCTV surveillance hardware engineered for 24/7 reliability.'}
          </p>

          {/* Key Technical Specifications Pills */}
          {topSpecs.length > 0 && (
            <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap gap-1.5">
              {topSpecs.map((spec, idx) => (
                <span
                  key={idx}
                  className="bg-slate-100 text-slate-700 text-[11px] font-medium px-2 py-0.5 rounded-md"
                >
                  <strong className="font-semibold text-slate-900">{spec.specKey}:</strong> {spec.specValue}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="mt-5 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
          <Link
            to={`/products/${product.slug}`}
            className="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg text-center transition-colors flex items-center justify-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5 text-slate-600" />
            <span>View Specs</span>
          </Link>

          <button
            onClick={() => openEnquiryModal(product)}
            className="py-2 px-3 bg-[#0B192C] hover:bg-sky-800 text-white text-xs font-bold rounded-lg text-center transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
          >
            <PhoneCall className="w-3.5 h-3.5 text-sky-400" />
            <span>Get Quote</span>
          </button>
        </div>
      </div>
    </div>
  );
}
