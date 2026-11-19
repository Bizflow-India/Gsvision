import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useWebsite } from '../../context/WebsiteContext';

export default function WhatsAppFloat() {
  const { settings } = useWebsite();
  const phone = (settings?.whatsappNumber || '918308209470').replace(/[^0-9]/g, '');

  const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(
    'Hello GS Vision team, I would like to enquire about your CCTV and Smart Security products and wholesale pricing.'
  )}`;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 bg-[#25D366] hover:bg-[#20ba59] text-white px-4 py-3 rounded-full shadow-2xl shadow-emerald-500/30 transition-all duration-300 hover:scale-105 group font-medium text-sm"
      title="Chat on WhatsApp"
      aria-label="Chat on WhatsApp"
    >
      <MessageCircle className="w-5 h-5 fill-white text-transparent group-hover:rotate-12 transition-transform" />
      <span className="hidden sm:inline font-semibold">WhatsApp Chat</span>
    </a>
  );
}
