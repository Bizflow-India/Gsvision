import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Public Layout & Pages
import PublicLayout from '../components/layout/PublicLayout';
import HomePage from '../pages/HomePage';
import ProductsPage from '../pages/ProductsPage';
import ProductDetailPage from '../pages/ProductDetailPage';
import SolutionsPage from '../pages/SolutionsPage';
import SolutionDetailPage from '../pages/SolutionDetailPage';
import AboutPage from '../pages/AboutPage';
import ContactPage from '../pages/ContactPage';

// New QR-Based Public Pages
import PublicWarrantyPage from '../pages/PublicWarrantyPage';
import PublicClaimTrackingPage from '../pages/PublicClaimTrackingPage';

// Admin Layout & Pages
import ProtectedRoute from './ProtectedRoute';
import AdminLayout from '../components/admin/AdminLayout';
import AdminLoginPage from '../pages/admin/AdminLoginPage';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import AdminProductsPage from '../pages/admin/AdminProductsPage';
import AdminCategoriesPage from '../pages/admin/AdminCategoriesPage';
import AdminEnquiriesPage from '../pages/admin/AdminEnquiriesPage';
import AdminSettingsPage from '../pages/admin/AdminSettingsPage';

// New Admin Warranty & Unit Management Modules
import AdminProductTypesPage from '../pages/admin/AdminProductTypesPage';
import AdminProductUnitsPage from '../pages/admin/AdminProductUnitsPage';
import AdminQrManagementPage from '../pages/admin/AdminQrManagementPage';
import AdminProductSalesPage from '../pages/admin/AdminProductSalesPage';
import AdminSoldProductsPage from '../pages/admin/AdminSoldProductsPage';
import AdminWarrantyManagementPage from '../pages/admin/AdminWarrantyManagementPage';
import AdminWarrantyClaimsPage from '../pages/admin/AdminWarrantyClaimsPage';
import AdminServiceRecordsPage from '../pages/admin/AdminServiceRecordsPage';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Pages */}
      <Route path="/" element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="products/:slug" element={<ProductDetailPage />} />
        <Route path="solutions" element={<SolutionsPage />} />
        <Route path="solutions/:slug" element={<SolutionDetailPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="contact" element={<ContactPage />} />
        
        {/* Public QR Code Warranty Landing & Tracking */}
        <Route path="warranty/:token" element={<PublicWarrantyPage />} />
        <Route path="product/warranty/:token" element={<PublicWarrantyPage />} />
        <Route path="warranty/track" element={<PublicClaimTrackingPage />} />
        <Route path="warranty-claim" element={<Navigate to="/warranty/track" replace />} />
        <Route path="product-registration" element={<Navigate to="/" replace />} />
      </Route>

      {/* Admin Login */}
      <Route path="/admin/login" element={<AdminLoginPage />} />

      {/* Admin Protected Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="products" element={<AdminProductsPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
        <Route path="enquiries" element={<AdminEnquiriesPage />} />

        {/* 8 Product & Warranty Management Submodules */}
        <Route path="product-types" element={<AdminProductTypesPage />} />
        <Route path="product-units" element={<AdminProductUnitsPage />} />
        <Route path="qr-management" element={<AdminQrManagementPage />} />
        <Route path="product-sales" element={<AdminProductSalesPage />} />
        <Route path="sold-products" element={<AdminSoldProductsPage />} />
        <Route path="warranties" element={<AdminWarrantyManagementPage />} />
        <Route path="warranty-claims" element={<AdminWarrantyClaimsPage />} />
        <Route path="service-records" element={<AdminServiceRecordsPage />} />

        {/* Legacy Route Redirects */}
        <Route path="product-registration" element={<Navigate to="/admin/product-units" replace />} />
        <Route path="registered-products" element={<Navigate to="/admin/product-units" replace />} />
        <Route path="qr-codes" element={<Navigate to="/admin/qr-management" replace />} />
        <Route path="service-history" element={<Navigate to="/admin/service-records" replace />} />

        <Route path="settings" element={<AdminSettingsPage />} />
      </Route>

      {/* 404 Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
