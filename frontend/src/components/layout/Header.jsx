import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Search, ChevronDown, Menu, X, Shield, PhoneCall } from 'lucide-react';
import { useWebsite } from '../../context/WebsiteContext';
import MegaMenu from './MegaMenu';

export default function Header({ onMobileMenuToggle }) {
  const { categories, openEnquiryModal } = useWebsite();
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const navigate = useNavigate();
  const headerRef = useRef(null);
  const menuTimeoutRef = useRef(null);

  const handleMenuMouseEnter = () => {
    if (menuTimeoutRef.current) clearTimeout(menuTimeoutRef.current);
    setMegaMenuOpen(true);
  };

  const handleMenuMouseLeave = () => {
    menuTimeoutRef.current = setTimeout(() => {
      setMegaMenuOpen(false);
    }, 180);
  };

  useEffect(() => {
    return () => {
      if (menuTimeoutRef.current) clearTimeout(menuTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
    }
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 text-sm font-semibold tracking-wide transition-colors relative flex items-center gap-1 ${
      isActive
        ? 'text-sky-600 font-bold'
        : 'text-slate-700 hover:text-sky-600'
    }`;

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-[9999] bg-white transition-all duration-200 ${
        isScrolled
          ? 'shadow-md py-2 border-b border-slate-200'
          : 'shadow-xs py-3.5 border-b border-slate-100'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 shrink-0 group">
            <img
              src="/assets/logo.png"
              alt="GS Vision - Smart Vision, Smart Security"
              className="h-10 sm:h-12 w-auto object-contain transition-transform group-hover:scale-102"
              onError={(e) => {
                e.target.onerror = null;
                e.target.style.display = 'none';
                e.target.nextSibling.style.display = 'flex';
              }}
            />
            {/* Fallback branded text if logo fails to render */}
            <div className="hidden items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-[#0B192C] flex items-center justify-center text-white font-black text-xl shadow-md">
                GS
              </div>
              <div>
                <span className="text-xl font-black text-[#0B192C] tracking-tight block leading-none">
                  GS VISION
                </span>
                <span className="text-[10px] font-bold text-sky-600 tracking-wider uppercase block mt-0.5">
                  Smart Vision • Smart Security
                </span>
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            <NavLink to="/" className={navLinkClass}>
              Home
            </NavLink>

            {/* Products with Mega Menu trigger */}
            <div
              className="flex items-center"
              onMouseEnter={handleMenuMouseEnter}
              onMouseLeave={handleMenuMouseLeave}
            >
              <NavLink
                to="/products"
                className={navLinkClass}
                onClick={() => setMegaMenuOpen(false)}
              >
                <span>Products</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    megaMenuOpen ? 'rotate-180 text-sky-600' : 'text-slate-400'
                  }`}
                />
              </NavLink>

              {megaMenuOpen && (
                <MegaMenu
                  categories={categories}
                  onClose={() => setMegaMenuOpen(false)}
                  onMouseEnter={handleMenuMouseEnter}
                  onMouseLeave={handleMenuMouseLeave}
                />
              )}
            </div>

            <NavLink to="/solutions" className={navLinkClass}>
              Solutions
            </NavLink>

            <NavLink to="/about" className={navLinkClass}>
              About Us
            </NavLink>

            <NavLink to="/contact" className={navLinkClass}>
              Contact Us
            </NavLink>
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-3">
            {/* Search Box / Button */}
            <form
              onSubmit={handleSearchSubmit}
              className="relative hidden md:flex items-center"
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search cameras, SMPS, PoE..."
                className="w-48 xl:w-64 text-xs pl-8 pr-3 py-2 bg-slate-100 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-full focus:outline-hidden focus:ring-2 focus:ring-sky-500 focus:w-72 transition-all duration-300"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
            </form>

            {/* Quick Enquiry CTA */}
            <button
              onClick={() => openEnquiryModal()}
              className="hidden sm:inline-flex items-center gap-2 bg-[#0B192C] hover:bg-sky-800 text-white text-xs font-bold px-4 py-2.5 rounded-full shadow-sm hover:shadow-md shadow-sky-950/20 transition-all cursor-pointer"
            >
              <PhoneCall className="w-3.5 h-3.5 text-sky-400" />
              <span>Get Quotation</span>
            </button>

            {/* Mobile search toggle */}
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className="p-2 text-slate-600 hover:text-sky-600 hover:bg-slate-100 rounded-lg md:hidden"
              aria-label="Toggle search"
            >
              <Search className="w-5 h-5" />
            </button>

            {/* Mobile menu trigger */}
            <button
              onClick={onMobileMenuToggle}
              className="p-2 text-slate-700 hover:text-sky-600 hover:bg-slate-100 rounded-lg lg:hidden"
              aria-label="Open mobile navigation"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Mobile Search Input Drawer */}
        {searchOpen && (
          <form
            onSubmit={handleSearchSubmit}
            className="mt-3 pt-3 border-t border-slate-100 md:hidden flex items-center gap-2"
          >
            <div className="relative flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search cameras, SMPS, PoE..."
                className="w-full text-sm pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500"
                autoFocus
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0B192C] text-white text-xs font-bold rounded-lg"
            >
              Search
            </button>
          </form>
        )}
      </div>
    </header>
  );
}
