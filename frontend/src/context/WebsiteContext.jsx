import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const WebsiteContext = createContext(null);

export const WebsiteProvider = ({ children }) => {
  const [settings, setSettings] = useState({
    siteName: 'GS Vision - Smart Vision, Smart Security',
    tagline: 'Smart Vision, Smart Security Systems',
    phone: '+91 83082 09470',
    whatsappNumber: '918308209470',
    email: 'sales@gsvision.com',
    supportEmail: 'contact@gsvision.com',
    address: 'Orange Corner, Sangamner, Dist. Ahilyanagar, Maharashtra - 422605',
    workingHours: 'Mon - Sat: 9:30 AM - 7:30 PM'
  });
  const [categories, setCategories] = useState([]);
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);

  // Enquiry modal state
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [selectedProductForEnquiry, setSelectedProductForEnquiry] = useState(null);

  const openEnquiryModal = (product = null) => {
    setSelectedProductForEnquiry(product);
    setEnquiryModalOpen(true);
  };

  const closeEnquiryModal = () => {
    setSelectedProductForEnquiry(null);
    setEnquiryModalOpen(false);
  };

  const fetchGlobalData = async () => {
    try {
      const [settingsRes, categoriesRes] = await Promise.all([
        api.get('/settings').catch(() => ({ data: { settings: null, banners: [] } })),
        api.get('/categories').catch(() => ({ data: { categories: [] } }))
      ]);

      if (settingsRes.data.settings) {
        setSettings(settingsRes.data.settings);
      }
      if (settingsRes.data.banners) {
        setBanners(settingsRes.data.banners);
      }
      if (categoriesRes.data.categories) {
        setCategories(categoriesRes.data.categories);
      }
    } catch (err) {
      console.error('Failed to load global website data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGlobalData();
  }, []);

  return (
    <WebsiteContext.Provider
      value={{
        settings,
        categories,
        banners,
        loading,
        enquiryModalOpen,
        selectedProductForEnquiry,
        openEnquiryModal,
        closeEnquiryModal,
        refreshGlobalData: fetchGlobalData
      }}
    >
      {children}
    </WebsiteContext.Provider>
  );
};

export const useWebsite = () => {
  const context = useContext(WebsiteContext);
  if (!context) {
    throw new Error('useWebsite must be used within a WebsiteProvider');
  }
  return context;
};
