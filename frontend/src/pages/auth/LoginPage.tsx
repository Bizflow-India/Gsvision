import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/api';
import { Shield, Lock, Mail, ArrowRight, AlertCircle, Eye, EyeOff, CheckCircle2, KeyRound } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState(() => localStorage.getItem('gsvision_remembered_email') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [slowNotice, setSlowNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initial Admin Setup dialog state
  const [setupRequired, setSetupRequired] = useState(false);
  const [isSetupModalOpen, setIsSetupModalOpen] = useState(false);
  const [setupData, setSetupData] = useState({
    name: 'Company Super Admin',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [setupLoading, setSetupLoading] = useState(false);
  const [setupMessage, setSetupMessage] = useState<string | null>(null);

  useEffect(() => {
    // Check if initial admin setup is required
    authApi.getSetupStatus()
      .then((res) => {
        if (res.data.success && res.data.data?.setupRequired) {
          setSetupRequired(true);
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSlowNotice(false);
    setLoading(true);
    const slowTimer = window.setTimeout(() => setSlowNotice(true), 3000);

    try {
      const trimmedIdentifier = email.trim();
      if (!trimmedIdentifier) {
        setError('Please enter your company administrator email or username.');
        setLoading(false);
        return;
      }

      if (rememberMe) {
        localStorage.setItem('gsvision_remembered_email', trimmedIdentifier);
      } else {
        localStorage.removeItem('gsvision_remembered_email');
      }

      await login(trimmedIdentifier, password, rememberMe);
      navigate('/admin');
    } catch (err: any) {
      console.error('Login error', err);
      const msg = err.response?.data?.message || err.message || 'Authentication failed. Please verify your credentials.';
      setError(msg);
    } finally {
      window.clearTimeout(slowTimer);
      setSlowNotice(false);
      setLoading(false);
    }
  };

  const handleInitialAdminSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (setupData.password !== setupData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setSetupLoading(true);
    setError(null);

    try {
      const res = await authApi.setupInitialAdmin({
        email: setupData.email.trim(),
        password: setupData.password,
        name: setupData.name.trim(),
      });
      if (res.data.success) {
        setSetupMessage('Initial Super Admin configured! Signing in...');
        setIsSetupModalOpen(false);
        setSetupRequired(false);
        // Automatically authenticate and navigate to admin portal
        await login(setupData.email.trim(), setupData.password, true);
        navigate('/admin');
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || err.message || 'Setup failed');
    } finally {
      setSetupLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-5xl h-96 bg-blue-600/10 blur-3xl pointer-events-none rounded-full" />

      {/* GS Vision Branding Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center">
        <div className="inline-flex items-center justify-center mb-3">
          <img
            src="/logo-white.png"
            alt="GS Vision Logo"
            className="h-20 w-auto object-contain drop-shadow-[0_0_24px_rgba(0,160,227,0.3)] mx-auto"
          />
        </div>
        <p className="mt-1 text-xs uppercase tracking-widest text-cyan-400 font-bold">
          CCTV Dealer, Product Lot & Warranty Management System
        </p>
        <span className="inline-block mt-2 px-3 py-1 bg-slate-900/80 border border-slate-800 rounded-full text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          Company Internal Management Portal
        </span>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 py-8 px-6 shadow-2xl rounded-2xl sm:px-10">
          {setupRequired && (
            <div className="mb-5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-between">
              <span className="font-medium">Initial system setup required.</span>
              <button
                type="button"
                onClick={() => setIsSetupModalOpen(true)}
                className="px-2.5 py-1 bg-amber-500 text-slate-950 rounded-lg text-xs font-bold hover:bg-amber-400"
              >
                Setup Admin
              </button>
            </div>
          )}

          {setupMessage && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{setupMessage}</span>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Company Administrator Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@gsvision.com"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-slate-600 font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-9 pr-10 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-slate-600 font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-500 hover:text-slate-300"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-950 text-blue-600 focus:ring-blue-500"
                />
                <span>Remember Email</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl text-white font-bold text-sm bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  Sign In to Admin Dashboard
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
            {loading && slowNotice && (
              <p className="text-[11px] text-center text-blue-300/90 mt-2">
                Waking up backend server — first request after idle may take ~20s...
              </p>
            )}
          </form>

          {/* Secure First-Time Admin Setup Trigger */}
          {setupRequired && (
            <div className="mt-5 pt-4 border-t border-slate-800 text-center">
              <button
                type="button"
                onClick={() => setIsSetupModalOpen(true)}
                className="text-slate-400 hover:text-slate-300 text-xs inline-flex items-center gap-1 font-semibold"
              >
                <KeyRound className="w-3.5 h-3.5 text-blue-400" />
                First Time? Setup Primary Super Admin
              </button>
            </div>
          )}
        </div>

        {/* Public Lot Scan Quick Navigation */}
        <div className="mt-6 text-center">
          <p className="text-xs text-slate-500">
            Scanning a physical CCTV carton lot QR sticker?{' '}
            <button
              onClick={() => navigate('/scan/demo')}
              className="font-bold text-blue-400 hover:underline inline-flex items-center gap-0.5"
            >
              Open QR Scanner
            </button>
          </p>
        </div>
      </div>

      {/* First Admin Setup Modal */}
      {isSetupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <h3 className="text-base font-bold text-white mb-1">Setup Primary Company Super Admin</h3>
            <p className="text-xs text-slate-400 mb-4">
              Configure the initial administrative account for GS Vision management.
            </p>

            <form onSubmit={handleInitialAdminSetup} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Administrator Name</label>
                <input
                  type="text"
                  required
                  value={setupData.name}
                  onChange={(e) => setSetupData({ ...setupData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Company Email *</label>
                <input
                  type="email"
                  required
                  value={setupData.email}
                  onChange={(e) => setSetupData({ ...setupData, email: e.target.value })}
                  placeholder="admin@gsvision.com"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Master Password (min 6 chars) *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={setupData.password}
                  onChange={(e) => setSetupData({ ...setupData, password: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Confirm Password *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={setupData.confirmPassword}
                  onChange={(e) => setSetupData({ ...setupData, confirmPassword: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsSetupModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-bold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={setupLoading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold disabled:opacity-50"
                >
                  {setupLoading ? 'Configuring...' : 'Initialize Super Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
