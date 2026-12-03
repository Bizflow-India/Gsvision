import React, { Suspense, lazy, useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { warmUpBackend } from '../../services/api';
import {
  LayoutDashboard,
  Users,
  Cctv,
  Boxes,
  QrCode,
  ShieldCheck,
  History,
  Settings,
  LogOut,
  Menu,
  X
} from 'lucide-react';
import { cn } from '../../utils/cn';

const QrScannerModal = lazy(() =>
  import('../common/QrScannerModal').then((m) => ({ default: m.QrScannerModal }))
);

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Keep Render backend warm every 4 minutes while admin portal is active
  useEffect(() => {
    const id = window.setInterval(() => warmUpBackend(), 240_000);
    return () => window.clearInterval(id);
  }, []);

  // Primary Management Modules
  const navItems = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/dealers', label: 'Dealer Management', icon: Users },
    { to: '/admin/products', label: 'Product Management', icon: Cctv },
    { to: '/admin/qr-inventory', label: 'QR Inventory', icon: QrCode },
    { to: '/admin/lots', label: 'Lot Management', icon: Boxes },
    { to: '/admin/qr', label: 'Box Sticker Hub', icon: ShieldCheck },
    { to: '/admin/warranty-status', label: 'Warranty Status', icon: ShieldCheck },
    { to: '/admin/logs', label: 'Activity Logs', icon: History },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="h-screen w-full bg-slate-50 flex flex-col md:flex-row overflow-hidden">
      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Top Header */}
      <div className="md:hidden bg-slate-950 text-white p-4 flex items-center justify-between border-b border-slate-800 shrink-0 z-30">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo-icon-white.png"
            alt="GS Vision"
            className="w-8 h-8 object-contain drop-shadow-[0_0_8px_rgba(0,160,227,0.35)]"
          />
          <div>
            <h1 className="font-extrabold text-sm tracking-tight text-white leading-none">
              GS <span className="text-cyan-400">VISION</span>
            </h1>
            <span className="text-[10px] text-blue-400 font-semibold uppercase tracking-wider">Company Admin</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsScannerOpen(true)}
            className="p-2 bg-blue-600/80 rounded-lg text-white"
            title="Scan QR Code"
          >
            <QrCode className="w-4 h-4" />
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 bg-slate-800 rounded-lg text-white"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Desktop & Mobile Sidebar - FIXED / NEVER SCROLLS WITH MAIN CONTENT */}
      <aside
        className={cn(
          'bg-slate-950 text-slate-300 w-64 flex flex-col border-r border-slate-800 shrink-0 h-full z-50 md:z-30 transition-transform duration-200',
          'fixed inset-y-0 left-0 md:static md:translate-x-0',
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
      >
        {/* Brand */}
        <div className="p-4 border-b border-slate-800/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <img
              src="/logo-icon-white.png"
              alt="GS Vision"
              className="w-10 h-10 object-contain drop-shadow-[0_0_12px_rgba(0,160,227,0.35)]"
            />
            <div>
              <h1 className="font-extrabold text-base tracking-tight text-white leading-tight flex items-center gap-1">
                GS <span className="text-cyan-400">VISION</span>
              </h1>
              <span className="text-[9px] text-slate-400 font-semibold uppercase tracking-wider block">
                Internal Management
              </span>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden text-slate-400 hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Admin Session Badge */}
        <div className="p-3 mx-3 my-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-blue-500/20 border border-blue-400/30 text-blue-400 flex items-center justify-center font-bold text-xs shrink-0">
            ADM
          </div>
          <div className="overflow-hidden min-w-0">
            <p className="text-xs font-bold text-white truncate">{user?.name || 'Company Admin'}</p>
            <p className="text-[10px] text-slate-400 font-mono truncate">{user?.email}</p>
          </div>
        </div>

        {/* Quick Camera QR Action */}
        <div className="px-3 mb-2 shrink-0">
          <button
            onClick={() => setIsScannerOpen(true)}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-bold rounded-lg shadow-md hover:from-blue-500 hover:to-indigo-500 transition-all cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5" /> Scan QR Code
          </button>
        </div>

        {/* Navigation Links - Internal Scroll if screen height is constrained */}
        <nav className="flex-1 min-h-0 px-3 py-1 space-y-0.5 overflow-y-auto custom-scrollbar">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-colors',
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-white'
                )
              }
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Footer Logout - PERMANENTLY PINNED AT THE BOTTOM OF SIDEBAR */}
        <div className="p-3 border-t border-slate-800/80 shrink-0 mt-auto bg-slate-950">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area - INDEPENDENT SCROLL */}
      <main className="flex-1 flex flex-col min-w-0 h-full overflow-y-auto">
        <Outlet />
      </main>

      {/* Camera QR Scanner Modal (lazy loaded only when opened) */}
      {isScannerOpen && (
        <Suspense fallback={null}>
          <QrScannerModal isOpen={isScannerOpen} onClose={() => setIsScannerOpen(false)} />
        </Suspense>
      )}
    </div>
  );
};
