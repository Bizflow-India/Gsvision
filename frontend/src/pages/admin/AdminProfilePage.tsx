import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Shield, Mail, Key, UserCheck, Calendar } from 'lucide-react';

export const AdminProfilePage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-3xl mx-auto w-full">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
          <Shield className="w-6 h-6 text-blue-600" />
          Company Administrator Profile
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Active session identity and permissions for GS Vision internal operations
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black text-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
            GS
          </div>
          <div>
            <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              {user?.role || 'SUPER_ADMIN'}
            </span>
            <h2 className="text-xl font-black text-slate-900 mt-1">{user?.name || 'Administrator'}</h2>
            <p className="text-xs text-slate-500 font-mono">{user?.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-slate-400 font-bold uppercase text-[10px] block mb-1">Account Role</span>
            <span className="font-bold text-slate-900">{user?.role}</span>
          </div>
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-slate-400 font-bold uppercase text-[10px] block mb-1">Status</span>
            <span className="inline-flex items-center text-emerald-700 font-bold gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> Active & Verified
            </span>
          </div>
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-slate-400 font-bold uppercase text-[10px] block mb-1">Company Entity</span>
            <span className="font-semibold text-slate-800">GS Vision Technologies Pvt. Ltd.</span>
          </div>
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-slate-400 font-bold uppercase text-[10px] block mb-1">Permissions Scope</span>
            <span className="font-semibold text-slate-800">Full System Administration</span>
          </div>
        </div>
      </div>
    </div>
  );
};
