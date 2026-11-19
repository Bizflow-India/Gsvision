import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ShieldCheck, ArrowRight, PhoneCall } from 'lucide-react';
import { useWebsite } from '../../context/WebsiteContext';
import SafeImage from '../common/SafeImage';

export default function HeroBanner() {
  const { banners, openEnquiryModal } = useWebsite();
  const [currentSlide, setCurrentSlide] = useState(0);

  const fallbackBanners = [
    {
      id: 'default-1',
      title: 'Smart Vision.. Smart Security Systems',
      subtitle: 'Complete CCTV surveillance range, HD cameras, SMPS power supplies, and 200+ accessories with NO Minimum Order Quantity (No MOQ).',
      ctaText: 'Explore Products',
      ctaUrl: '/products',
      imageUrl: '/assets/categories/cctv.png'
    },
    {
      id: 'default-2',
      title: 'Solar Powered 4G PTZ Security Cameras',
      subtitle: 'Continuous 360° outdoor surveillance without WiFi or AC power grid dependency. High efficiency solar panel with dual battery.',
      ctaText: 'View Solar Cameras',
      ctaUrl: '/products?category=solar-ptz-cameras',
      imageUrl: '/assets/products/gs-vision-collection.png'
    },
    {
      id: 'default-3',
      title: 'High Performance CCTV SMPS & PoE Switches',
      subtitle: '100% pure copper transformer coils, overload and surge protection for uncompromised 24/7 system uptime.',
      ctaText: 'View Power & Network',
      ctaUrl: '/products?category=power-supplies',
      imageUrl: '/assets/products/placeholder.jpg'
    }
  ];

  const slides = banners && banners.length > 0 ? banners : fallbackBanners;

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const active = slides[currentSlide] || slides[0];

  return (
    <div className="relative bg-[#0B192C] text-white overflow-hidden min-h-[500px] lg:min-h-[560px] flex items-center">
      {/* Background ambient lighting effects */}
      <div className="absolute inset-0 bg-radial-gradient from-sky-900/40 via-transparent to-transparent pointer-events-none" />
      <div className="absolute -top-24 -right-24 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Grid Pattern overlay for high-tech security feel */}
      <div
        className="absolute inset-0 opacity-5 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(#38bdf8 1px, transparent 1px)',
          backgroundSize: '24px 24px'
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 relative z-10 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Text Column */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            {/* Enterprise Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs font-semibold tracking-wide shadow-xs">
              <ShieldCheck className="w-4 h-4 text-sky-400" />
              <span>Commercial & Industrial Security Specialist</span>
            </div>

            {/* Main Heading */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight sm:leading-none">
              {active.title}
            </h1>

            {/* Subtitle */}
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-normal">
              {active.subtitle}
            </p>

            {/* CTAs */}
            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-4">
              <Link
                to={active.ctaUrl || '/products'}
                className="px-6 py-3.5 bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-sky-600/30 transition-all flex items-center gap-2 group"
              >
                <span>{active.ctaText || 'Explore Products'}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>

              <button
                onClick={() => openEnquiryModal()}
                className="px-6 py-3.5 bg-slate-800/80 hover:bg-slate-700/80 text-white font-semibold text-sm rounded-xl border border-slate-700 shadow-sm transition-all flex items-center gap-2 cursor-pointer"
              >
                <PhoneCall className="w-4 h-4 text-sky-400" />
                <span>Request Wholesale Quote</span>
              </button>
            </div>

            {/* Highlights Bar */}
            <div className="pt-4 grid grid-cols-3 gap-4 border-t border-slate-800/80 max-w-lg mx-auto lg:mx-0 text-left">
              <div>
                <span className="block text-xl font-bold text-white">100%</span>
                <span className="text-[11px] text-slate-400">Pure Copper Coils</span>
              </div>
              <div>
                <span className="block text-xl font-bold text-white">No MOQ</span>
                <span className="text-[11px] text-slate-400">Wholesale Dispatch</span>
              </div>
              <div>
                <span className="block text-xl font-bold text-white">2 Years</span>
                <span className="text-[11px] text-slate-400">Official Warranty</span>
              </div>
            </div>
          </div>

          {/* Right Product Visual Image */}
          <div className="lg:col-span-5 flex items-center justify-center relative">
            <div className="relative w-72 h-72 sm:w-88 sm:h-88 flex items-center justify-center">
              {/* Glowing circular backdrop */}
              <div className="absolute inset-0 bg-gradient-to-tr from-sky-600/20 to-blue-400/10 rounded-full filter blur-xl" />

              <SafeImage
                key={active.imageUrl}
                src={active.imageUrl}
                alt={active.title}
                type="banner"
                className="max-h-full max-w-full object-contain filter drop-shadow-2xl relative z-10 transition-all duration-700 hover:scale-105"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Slide Navigation Controls */}
      {slides.length > 1 && (
        <>
          <button
            onClick={prevSlide}
            className="absolute left-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-slate-900/60 hover:bg-slate-900 text-white border border-slate-700/60 transition-all z-20 cursor-pointer hidden sm:block"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={nextSlide}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-slate-900/60 hover:bg-slate-900 text-white border border-slate-700/60 transition-all z-20 cursor-pointer hidden sm:block"
            aria-label="Next slide"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Slide Indicator Dots */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentSlide(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  currentSlide === idx ? 'w-8 bg-sky-500' : 'w-2 bg-slate-600 hover:bg-slate-500'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
