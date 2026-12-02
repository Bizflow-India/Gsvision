import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ShieldCheck, ShieldAlert, Wrench } from 'lucide-react';
import { AdminWarrantyManagementPage } from './AdminWarrantyManagementPage';
import { AdminClaimsPage } from './AdminClaimsPage';

export const AdminWarrantyStatusPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'claims' ? 'claims' : 'status';
  const [activeTab, setActiveTab] = useState<'status' | 'claims'>(initialTab);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab === 'claims') {
      setActiveTab('claims');
    } else if (paramTab === 'status') {
      setActiveTab('status');
    }
  }, [searchParams]);

  const handleTabChange = (tab: 'status' | 'claims') => {
    setActiveTab(tab);
    setSearchParams(tab === 'claims' ? { tab: 'claims' } : {});
  };

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
      {/* Unified Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-blue-600" />
            Warranty Status & Claims
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Monitor lot warranty status, expiration terms, void overrides, and manage warranty claims in one place
          </p>
        </div>

        {/* Section Switcher */}
        <div className="inline-flex p-1 bg-slate-200/70 rounded-xl border border-slate-200 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => handleTabChange('status')}
            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'status'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Warranty Status
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('claims')}
            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'claims'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            Warranty Claims
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'status' ? (
        <AdminWarrantyManagementPage embedded />
      ) : (
        <AdminClaimsPage embedded />
      )}
    </div>
  );
};
