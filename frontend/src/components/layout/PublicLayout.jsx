import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import TopBar from './TopBar';
import Header from './Header';
import Footer from './Footer';
import MobileNav from './MobileNav';
import WhatsAppFloat from '../common/WhatsAppFloat';
import EnquiryModal from '../common/EnquiryModal';

export default function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">
      {/* 1. Top Contact Information Bar */}
      <TopBar />

      {/* 2. Main Sticky Navigation Header */}
      <Header onMobileMenuToggle={() => setMobileMenuOpen(true)} />

      {/* 3. Mobile Navigation Drawer */}
      <MobileNav isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      {/* 4. Page Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* 5. Professional Footer */}
      <Footer />

      {/* 6. Floating WhatsApp Button */}
      <WhatsAppFloat />

      {/* 7. Global Quotation Enquiry Modal */}
      <EnquiryModal />
    </div>
  );
}
