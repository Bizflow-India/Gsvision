import React from 'react';
import { NavLink, useNavigate, Outlet, Link } from 'react-router-dom';
import {
  LayoutDashboard, Package, FolderTree, MessageSquare,
  Settings, LogOut, Shield, ExternalLink, User,
  QrCode, ClipboardList, ScanLine, ShieldCheck, FileWarning, Wrench,
  Layers, ShoppingCart, FileText
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminLayout() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const navClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-sky-600 text-white shadow-xs'
        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
    }`;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-[#0B192C] text-white flex flex-col justify-between shrink-0">
        <div>
          {/* Logo / Header */}
          <div className="p-6 border-b border-slate-800 flex items-center justify-between">
            <Link to="/admin/dashboard" className="flex items-center gap-2.5">
              <Shield className="w-6 h-6 text-sky-400" />
              <div>
                <span className="font-bold text-sm block leading-none">GS VISION</span>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block mt-1">Admin Console</span>
              </div>
            </Link>
          </div>

          {/* Nav links */}
          <nav className="p-4 space-y-1">
            <NavLink to="/admin/dashboard" className={navClass}>
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </NavLink>

            <NavLink to="/admin/products" className={navClass}>
              <Package className="w-4 h-4" />
              <span>Products Management</span>
            </NavLink>

            <NavLink to="/admin/categories" className={navClass}>
              <FolderTree className="w-4 h-4" />
              <span>Categories</span>
            </NavLink>

            <NavLink to="/admin/enquiries" className={navClass}>
              <MessageSquare className="w-4 h-4" />
              <span>Enquiries & Quotes</span>
            </NavLink>

            <div className="pt-3 pb-1">
              <span className="px-3.5 text-[10px] font-bold uppercase tracking-wider text-sky-400">
                PRODUCT & WARRANTY MANAGEMENT
              </span>
            </div>

            <NavLink to="/admin/product-types" className={navClass}>
              <Layers className="w-4 h-4" />
              <span>1. Product Types</span>
            </NavLink>

            <NavLink to="/admin/product-units" className={navClass}>
              <QrCode className="w-4 h-4" />
              <span>2. Product Units / Serials</span>
            </NavLink>

            <NavLink to="/admin/qr-management" className={navClass}>
              <ScanLine className="w-4 h-4" />
              <span>3. QR Code Management</span>
            </NavLink>

            <NavLink to="/admin/product-sales" className={navClass}>
              <ShoppingCart className="w-4 h-4" />
              <span>4. Product Sales Management</span>
            </NavLink>

            <NavLink to="/admin/sold-products" className={navClass}>
              <FileText className="w-4 h-4" />
              <span>5. Sold Products</span>
            </NavLink>

            <NavLink to="/admin/warranties" className={navClass}>
              <ShieldCheck className="w-4 h-4" />
              <span>6. Warranty Management</span>
            </NavLink>

            <NavLink to="/admin/warranty-claims" className={navClass}>
              <FileWarning className="w-4 h-4" />
              <span>7. Warranty Claims</span>
            </NavLink>

            <NavLink to="/admin/service-records" className={navClass}>
              <Wrench className="w-4 h-4" />
              <span>8. Service & Repair</span>
            </NavLink>

            <div className="pt-3 pb-1">
              <span className="px-3.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                System
              </span>
            </div>

            <NavLink to="/admin/settings" className={navClass}>
              <Settings className="w-4 h-4" />
              <span>Site & Banners</span>
            </NavLink>
          </nav>
        </div>

        {/* Footer info & Logout */}
        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center justify-between px-2 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <User className="w-3.5 h-3.5 text-sky-400" />
              <span className="truncate max-w-[120px] font-medium text-slate-300">{admin?.name || 'Administrator'}</span>
            </div>
            <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded-full text-slate-400 font-mono">
              {admin?.role || 'ADMIN'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <Link
              to="/"
              target="_blank"
              className="py-2 px-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Live Site</span>
            </Link>

            <button
              onClick={handleLogout}
              className="py-2 px-2.5 bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3 h-3" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-6 sm:p-10 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
