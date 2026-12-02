import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';

// Layout
import { AdminLayout } from './components/layout/AdminLayout';

// Pages
import { LoginPage } from './pages/auth/LoginPage';
import { PublicScanPage } from './pages/public/PublicScanPage';

// Admin Modules
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminDealersPage } from './pages/admin/AdminDealersPage';
import { AdminProductsPage } from './pages/admin/AdminProductsPage';
import { AdminQrInventoryPage } from './pages/admin/AdminQrInventoryPage';
import { AdminLotsPage } from './pages/admin/AdminLotsPage';
import { AdminQrManagementPage } from './pages/admin/AdminQrManagementPage';
import { AdminWarrantyStatusPage } from './pages/admin/AdminWarrantyStatusPage';
import { AdminActivityLogsPage } from './pages/admin/AdminActivityLogsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

const RootRedirect: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to="/admin" replace />;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/scan" element={<Navigate to="/scan/demo" replace />} />
          <Route path="/scan/:qrToken" element={<PublicScanPage />} />

          {/* Company Administrator Protected Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="dealers" element={<AdminDealersPage />} />
              <Route path="products" element={<AdminProductsPage />} />
              <Route path="qr-inventory" element={<AdminQrInventoryPage />} />
              <Route path="lots" element={<AdminLotsPage />} />
              <Route path="qr" element={<AdminQrManagementPage />} />
              <Route path="warranty-status" element={<AdminWarrantyStatusPage />} />
              <Route path="warranties" element={<Navigate to="/admin/warranty-status" replace />} />
              <Route path="claims" element={<Navigate to="/admin/warranty-status?tab=claims" replace />} />
              <Route path="logs" element={<AdminActivityLogsPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
              <Route path="profile" element={<Navigate to="/admin/settings" replace />} />
            </Route>
          </Route>

          {/* Fallback to Root */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
