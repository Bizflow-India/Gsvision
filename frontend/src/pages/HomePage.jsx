import React from 'react';
import HeroBanner from '../components/sections/HeroBanner';
import TrustMetrics from '../components/sections/TrustMetrics';
import CategoryGrid from '../components/sections/CategoryGrid';
import FeaturedProducts from '../components/sections/FeaturedProducts';
import SolutionsOverview from '../components/sections/SolutionsOverview';
import WhyChooseUs from '../components/sections/WhyChooseUs';
import ContactCtaSection from '../components/sections/ContactCtaSection';

export default function HomePage() {
  return (
    <div className="flex flex-col w-full">
      {/* 1. Hero Banner Carousel */}
      <HeroBanner />

      {/* 2. Enterprise Trust Metrics */}
      <TrustMetrics />

      {/* 3. Product Categories Grid */}
      <CategoryGrid />

      {/* 4. Featured Security Products with Tabs */}
      <FeaturedProducts />

      {/* 5. Tailored Security Solutions */}
      <SolutionsOverview />

      {/* 6. Why Choose GS Vision */}
      <WhyChooseUs />

      {/* 7. Express Contact & Wholesale Enquiry */}
      <ContactCtaSection />
    </div>
  );
}
