import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Home, Building2, Factory, Warehouse, Store, Sun,
  ShieldCheck, ArrowRight, CheckCircle2, PhoneCall
} from 'lucide-react';
import { useWebsite } from '../context/WebsiteContext';
import api from '../services/api';

const solutionIcons = {
  'residential-villa-security': Home,
  'commercial-office-security': Building2,
  'industrial-cctv-manufacturing': Factory,
  'warehouse-logistics-security': Warehouse,
  'shop-retail-surveillance': Store,
  'solar-4g-remote-sites': Sun,
};

export default function SolutionsPage() {
  const [solutions, setSolutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const { openEnquiryModal } = useWebsite();

  useEffect(() => {
    async function loadSolutions() {
      setLoading(true);
      try {
        const res = await api.get('/solutions');
        if (res.data.success) {
          setSolutions(res.data.solutions);
        }
      } catch (err) {
        console.error('Failed to load solutions:', err);
      } finally {
        setLoading(false);
      }
    }
    loadSolutions();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="bg-slate-50 min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Banner */}
        <div className="bg-gradient-to-r from-[#0B192C] to-[#1E3E62] text-white rounded-3xl p-8 sm:p-12 shadow-xl relative overflow-hidden">
          <div className="relative z-10 max-w-2xl space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-400 bg-sky-500/20 px-3 py-1 rounded-full border border-sky-400/30">
              Enterprise CCTV Architectures
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Smart Security Solutions For Every Industry
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              From residential perimeter defense and commercial offices to chemical plants, logistics hubs, and remote agricultural lands powered by 4G solar surveillance.
            </p>
            <div className="pt-2">
              <button
                onClick={() => openEnquiryModal()}
                className="px-6 py-3 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer"
              >
                <PhoneCall className="w-4 h-4" />
                <span>Consult a Security Architect</span>
              </button>
            </div>
          </div>
        </div>

        {/* Solutions Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {solutions.map((sol) => {
            const Icon = solutionIcons[sol.slug] || ShieldCheck;
            let keyPoints = [];
            try {
              keyPoints = typeof sol.keyPoints === 'string' ? JSON.parse(sol.keyPoints) : sol.keyPoints;
            } catch (e) {
              keyPoints = [];
            }

            return (
              <div
                key={sol.id}
                className="group bg-white rounded-3xl border border-slate-200 hover:border-sky-400 hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col justify-between"
              >
                <div className="p-6 sm:p-8 space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 group-hover:bg-[#0B192C] group-hover:text-white flex items-center justify-center transition-colors border border-sky-100">
                    <Icon className="w-6 h-6" />
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-sky-600 transition-colors">
                    {sol.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                    {sol.summary}
                  </p>

                  {/* Bullet points */}
                  {keyPoints.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      {keyPoints.slice(0, 3).map((pt, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                  <Link
                    to={`/solutions/${sol.slug}`}
                    className="text-xs font-bold text-sky-600 group-hover:text-sky-800 flex items-center gap-1.5"
                  >
                    <span>View Solution Architecture</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
