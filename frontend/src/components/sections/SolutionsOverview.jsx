import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Home, Building2, Factory, Warehouse, Store, Sun,
  ArrowRight, ShieldCheck
} from 'lucide-react';
import api from '../../services/api';

const solutionIcons = {
  'residential-villa-security': Home,
  'commercial-office-security': Building2,
  'industrial-cctv-manufacturing': Factory,
  'warehouse-logistics-security': Warehouse,
  'shop-retail-surveillance': Store,
  'solar-4g-remote-sites': Sun,
};

export default function SolutionsOverview() {
  const [solutions, setSolutions] = useState([]);

  useEffect(() => {
    async function loadSolutions() {
      try {
        const res = await api.get('/solutions');
        if (res.data.success) {
          setSolutions(res.data.solutions);
        }
      } catch (err) {
        console.error('Failed to load solutions:', err);
      }
    }
    loadSolutions();
  }, []);

  return (
    <section className="py-16 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-600 bg-sky-50 px-3 py-1 rounded-full border border-sky-200">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Tailored Security Architectures</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0B192C]">
            Industry-Specific Smart Security Solutions
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every facility presents unique security vulnerabilities. Discover customized CCTV hardware packages designed specifically for your industry.
          </p>
        </div>

        {/* Solutions Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {solutions.map((sol) => {
            const Icon = solutionIcons[sol.slug] || ShieldCheck;
            let keyPointsList = [];
            try {
              keyPointsList = typeof sol.keyPoints === 'string' ? JSON.parse(sol.keyPoints) : sol.keyPoints;
            } catch (e) {
              keyPointsList = [];
            }

            return (
              <div
                key={sol.id}
                className="group bg-white rounded-2xl border border-slate-200 hover:border-sky-400 hover:shadow-xl transition-all duration-300 p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 group-hover:bg-[#0B192C] group-hover:text-white flex items-center justify-center transition-colors mb-4 border border-sky-100">
                    <Icon className="w-6 h-6" />
                  </div>

                  <h3 className="text-base font-bold text-slate-900 group-hover:text-sky-600 transition-colors">
                    {sol.title}
                  </h3>

                  <p className="text-xs text-slate-500 mt-2 leading-relaxed line-clamp-2">
                    {sol.summary}
                  </p>

                  {/* Key highlights */}
                  {keyPointsList.length > 0 && (
                    <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-3">
                      {keyPointsList.slice(0, 2).map((point, idx) => (
                        <li key={idx} className="text-xs text-slate-600 flex items-start gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-sky-500 mt-1.5 shrink-0" />
                          <span className="line-clamp-1">{point}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-6 pt-3 border-t border-slate-100 flex items-center justify-between">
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

        <div className="mt-10 text-center">
          <Link
            to="/solutions"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-700 hover:text-sky-600 bg-white px-5 py-2.5 rounded-xl border border-slate-200 shadow-xs hover:shadow-md transition-all"
          >
            <span>Explore All Industry Solutions</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
