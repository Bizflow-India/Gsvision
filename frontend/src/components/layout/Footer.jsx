import React from 'react';
import { Link } from 'react-router-dom';
import {
  Phone, Mail, MapPin, Shield, Clock, MessageCircle,
  ChevronRight, Award, Lock
} from 'lucide-react';
import { useWebsite } from '../../context/WebsiteContext';

export default function Footer() {
  const { settings, categories } = useWebsite();

  return (
    <footer className="bg-[#070F1B] text-slate-300 pt-16 pb-8 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-slate-800">
          {/* Column 1 & 2: Brand & Address */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="inline-block">
              <img
                src="/assets/logo-white.png"
                alt="GS Vision"
                className="h-10 sm:h-11 w-auto object-contain"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = '/assets/logo.png';
                }}
              />
            </Link>

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              GS Vision is a leading CCTV and smart security hardware brand providing high-definition surveillance cameras, pure copper SMPS power supplies, smart PoE switches, and complete installation accessories with universal compatibility and direct manufacturer warranties.
            </p>

            <div className="space-y-2.5 pt-2 text-xs">
              <div className="flex items-start gap-2.5 text-slate-300">
                <MapPin className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <span>{settings?.address || 'Orange Corner, Sangamner, Dist. Ahilyanagar, Maharashtra - 422605'}</span>
              </div>

              <div className="flex items-center gap-2.5 text-slate-300">
                <Phone className="w-4 h-4 text-sky-400 shrink-0" />
                <a href={`tel:${settings?.phone || '+918308209470'}`} className="hover:text-white transition-colors">
                  {settings?.phone || '+91 83082 09470'}
                </a>
              </div>

              <div className="flex items-center gap-2.5 text-slate-300">
                <Mail className="w-4 h-4 text-sky-400 shrink-0" />
                <a href={`mailto:${settings?.email || 'sales@gsvision.com'}`} className="hover:text-white transition-colors">
                  {settings?.email || 'sales@gsvision.com'}
                </a>
              </div>

              <div className="flex items-center gap-2.5 text-slate-400">
                <Clock className="w-4 h-4 text-sky-400 shrink-0" />
                <span>{settings?.workingHours || 'Mon - Sat: 9:30 AM - 7:30 PM'}</span>
              </div>
            </div>
          </div>

          {/* Column 3: Products */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">
              Products
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id || cat.slug}>
                  <Link
                    to={`/products?category=${cat.slug}`}
                    className="hover:text-sky-400 transition-colors flex items-center gap-1 group"
                  >
                    <ChevronRight className="w-3 h-3 text-slate-600 group-hover:text-sky-400 transition-colors" />
                    <span>{cat.name}</span>
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/products"
                  className="text-sky-400 hover:text-sky-300 font-semibold block pt-1"
                >
                  View All Products →
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Solutions */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">
              Security Solutions
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <Link to="/solutions/residential-villa-security" className="hover:text-sky-400 transition-colors">
                  Residential Security
                </Link>
              </li>
              <li>
                <Link to="/solutions/commercial-office-security" className="hover:text-sky-400 transition-colors">
                  Commercial & Offices
                </Link>
              </li>
              <li>
                <Link to="/solutions/industrial-cctv-manufacturing" className="hover:text-sky-400 transition-colors">
                  Industrial CCTV & Plants
                </Link>
              </li>
              <li>
                <Link to="/solutions/warehouse-logistics-security" className="hover:text-sky-400 transition-colors">
                  Warehouse & Logistics
                </Link>
              </li>
              <li>
                <Link to="/solutions/shop-retail-surveillance" className="hover:text-sky-400 transition-colors">
                  Retail & Shop Security
                </Link>
              </li>
              <li>
                <Link to="/solutions/solar-4g-remote-sites" className="hover:text-sky-400 transition-colors">
                  Solar 4G Remote Sites
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 5: Corporate & Support */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">
              Corporate & Help
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <Link to="/about" className="hover:text-sky-400 transition-colors">
                  About GS Vision
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-sky-400 transition-colors">
                  Contact Technical Support
                </Link>
              </li>
              <li>
                <Link to="/warranty/track" className="hover:text-sky-400 transition-colors text-sky-400 font-semibold">
                  Track Warranty Claim
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-sky-400 transition-colors">
                  Warranty & Service Support
                </Link>
              </li>
              <li>
                <Link to="/products" className="hover:text-sky-400 transition-colors">
                  Wholesale Price Catalogue
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-sky-400 transition-colors flex items-center gap-1.5 pt-1 text-slate-400">
                  <Lock className="w-3 h-3 text-sky-400" />
                  <span>Admin & Dealer Login</span>
                </Link>
              </li>
            </ul>

            <div className="pt-3">
              <a
                href={`https://wa.me/${(settings?.whatsappNumber || '918308209470').replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-bold px-3 py-2 rounded-lg transition-colors shadow-sm"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom copyright bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} GS Vision – Smart Vision, Smart Security. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <span>Orange Corner, Sangamner, Maharashtra</span>
            <span>•</span>
            <span>Zero MOQ Wholesale Surveillance Hardware</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
