import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  X, ChevronDown, ChevronRight, Phone, Mail, MapPin,
  Shield, Send, ShieldAlert, LogIn
} from 'lucide-react';
import { useWebsite } from '../../context/WebsiteContext';

export default function MobileNav({ isOpen, onClose }) {
  const { categories, settings, openEnquiryModal } = useWebsite();
  const [categoriesExpanded, setCategoriesExpanded] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden overflow-hidden flex">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="relative w-full max-w-xs bg-white text-slate-800 shadow-2xl flex flex-col justify-between overflow-y-auto animate-in slide-in-from-left duration-200">
        <div>
          {/* Header */}
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-[#0B192C] text-white">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-sky-400" />
              <span className="font-bold text-sm tracking-wide">GS VISION</span>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Links */}
          <div className="p-4 space-y-1">
            <NavLink
              to="/"
              onClick={onClose}
              className={({ isActive }) =>
                `block px-3 py-2.5 rounded-lg text-sm font-semibold ${
                  isActive ? 'bg-sky-50 text-sky-700' : 'text-slate-700 hover:bg-slate-50'
                }`
              }
            >
              Home
            </NavLink>

            {/* Products Dropdown Accordion */}
            <div>
              <button
                onClick={() => setCategoriesExpanded(!categoriesExpanded)}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <span>Products & Categories</span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform ${
                    categoriesExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {categoriesExpanded && (
                <div className="pl-4 pr-1 py-1 space-y-1 bg-slate-50 rounded-lg mt-1 border border-slate-100">
                  <Link
                    to="/products"
                    onClick={onClose}
                    className="block px-3 py-2 text-xs font-bold text-sky-700 hover:underline"
                  >
                    All Products (Complete Catalog) →
                  </Link>
                  {categories.map((cat) => (
                    <Link
                      key={cat.id || cat.slug}
                      to={`/products?category=${cat.slug}`}
                      onClick={onClose}
                      className="block px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-sky-600 hover:bg-white rounded-md"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <NavLink
              to="/solutions"
              onClick={onClose}
              className={({ isActive }) =>
                `block px-3 py-2.5 rounded-lg text-sm font-semibold ${
                  isActive ? 'bg-sky-50 text-sky-700' : 'text-slate-700 hover:bg-slate-50'
                }`
              }
            >
              Solutions
            </NavLink>

            <NavLink
              to="/about"
              onClick={onClose}
              className={({ isActive }) =>
                `block px-3 py-2.5 rounded-lg text-sm font-semibold ${
                  isActive ? 'bg-sky-50 text-sky-700' : 'text-slate-700 hover:bg-slate-50'
                }`
              }
            >
              About Us
            </NavLink>

            <NavLink
              to="/contact"
              onClick={onClose}
              className={({ isActive }) =>
                `block px-3 py-2.5 rounded-lg text-sm font-semibold ${
                  isActive ? 'bg-sky-50 text-sky-700' : 'text-slate-700 hover:bg-slate-50'
                }`
              }
            >
              Contact Us
            </NavLink>

            <div className="pt-3 border-t border-slate-100 mt-2">
              <button
                onClick={() => {
                  onClose();
                  openEnquiryModal();
                }}
                className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Request Wholesale Quote</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer contact info inside drawer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 space-y-2.5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Phone className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <a href={`tel:${settings?.phone || '+918308209470'}`} className="hover:underline font-medium">
              {settings?.phone || '+91 83082 09470'}
            </a>
          </div>
          <div className="flex items-center gap-2">
            <Mail className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <a href={`mailto:${settings?.email || 'sales@gsvision.com'}`} className="hover:underline">
              {settings?.email || 'sales@gsvision.com'}
            </a>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>Sangamner, Maharashtra</span>
          </div>
          <div className="pt-2">
            <Link
              to="/admin/login"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-[11px] font-semibold"
            >
              <LogIn className="w-3 h-3" />
              <span>Dealer & Admin Portal Login</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
