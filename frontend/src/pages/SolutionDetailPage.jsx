import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ShieldCheck, ArrowLeft, CheckCircle2, PhoneCall, ChevronRight,
  Send, Sparkles
} from 'lucide-react';
import { useWebsite } from '../context/WebsiteContext';
import ProductCard from '../components/products/ProductCard';
import SafeImage from '../components/common/SafeImage';
import api from '../services/api';

export default function SolutionDetailPage() {
  const { slug } = useParams();
  const { openEnquiryModal } = useWebsite();

  const [solution, setSolution] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function loadSolution() {
      setLoading(true);
      setError(false);
      try {
        const res = await api.get(`/solutions/${slug}`);
        if (res.data.success && res.data.solution) {
          setSolution(res.data.solution);
        } else {
          setError(true);
        }
      } catch (err) {
        console.error('Failed to load solution:', err);
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    loadSolution();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="h-64 bg-slate-200 rounded-3xl animate-pulse mb-8" />
        <div className="space-y-4">
          <div className="h-8 bg-slate-200 rounded-md w-1/3" />
          <div className="h-4 bg-slate-200 rounded-md w-2/3" />
        </div>
      </div>
    );
  }

  if (error || !solution) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <h2 className="text-2xl font-bold text-slate-900">Security Solution Not Found</h2>
        <p className="text-sm text-slate-500">The requested solution could not be located.</p>
        <Link to="/solutions" className="px-5 py-2.5 bg-[#0B192C] text-white rounded-xl text-xs font-bold inline-block">
          Return to Solutions
        </Link>
      </div>
    );
  }

  let keyPointsList = [];
  try {
    keyPointsList = typeof solution.keyPoints === 'string' ? JSON.parse(solution.keyPoints) : solution.keyPoints;
  } catch (e) {
    keyPointsList = [];
  }

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-slate-500">
          <Link to="/" className="hover:text-slate-800">Home</Link>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <Link to="/solutions" className="hover:text-slate-800">Solutions</Link>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <span className="font-semibold text-slate-900">{solution.title}</span>
        </nav>

        {/* Hero Header */}
        <div className="bg-[#0B192C] text-white rounded-3xl p-8 sm:p-12 shadow-xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-400 bg-sky-500/20 px-3 py-1 rounded-full border border-sky-400/30">
              Industry Architecture
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white">
              {solution.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              {solution.description || solution.summary}
            </p>
            <div className="pt-2 flex items-center gap-4">
              <button
                onClick={() => openEnquiryModal()}
                className="px-6 py-3 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer"
              >
                <PhoneCall className="w-4 h-4" />
                <span>Get Solution Estimate</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 flex items-center justify-center">
            <SafeImage
              src={solution.imageUrl}
              type="category"
              alt={solution.title}
              className="max-h-64 object-contain filter drop-shadow-2xl"
            />
          </div>
        </div>

        {/* Key Features & Architecture Breakdown */}
        {keyPointsList.length > 0 && (
          <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-xs space-y-6">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-sky-600" />
              <h3 className="text-lg font-bold text-[#0B192C]">Core Solution Capabilities</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {keyPointsList.map((pt, idx) => (
                <div key={idx} className="flex items-start gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="text-xs sm:text-sm font-semibold text-slate-800 leading-relaxed">{pt}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recommended Products for this Solution */}
        {solution.solutionProducts && solution.solutionProducts.length > 0 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h3 className="text-xl font-bold text-[#0B192C]">Recommended Hardware For This Solution</h3>
                <p className="text-xs text-slate-500">Components field-tested for this industry deployment</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {solution.solutionProducts.map((sp) => (
                <ProductCard key={sp.productId} product={sp.product} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
