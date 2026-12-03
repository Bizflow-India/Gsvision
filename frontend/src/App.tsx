import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';

// Layout & Eager Auth Route
import { AdminLayout } from './components/layout/AdminLayout';
import { LoginPage } from './pages/auth/LoginPage';

// Lazy-loaded Routes for smaller initial bundle & faster startup
const PublicScanPage = lazy(() => import('./pages/public/PublicScanPage').then((m) => ({ default: m.PublicScanPage })));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
const AdminDealersPage = lazy(() => import('./pages/admin/AdminDealersPage').then((m) => ({ default: m.AdminDealersPage })));
const AdminProductsPage = lazy(() => import('./pages/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage })));
const AdminQrInventoryPage = lazy(() => import('./pages/admin/AdminQrInventoryPage').then((m) => ({ default: m.AdminQrInventoryPage })));
const AdminLotsPage = lazy(() => import('./pages/admin/AdminLotsPage').then((m) => ({ default: m.AdminLotsPage })));
const AdminQrManagementPage = lazy(() => import('./pages/admin/AdminQrManagementPage').then((m) => ({ default: m.AdminQrManagementPage })));
const AdminWarrantyStatusPage = lazy(() => import('./pages/admin/AdminWarrantyStatusPage').then((m) => ({ default: m.AdminWarrantyStatusPage })));
const AdminActivityLogsPage = lazy(() => import('./pages/admin/AdminActivityLogsPage').then((m) => ({ default: m.AdminActivityLogsPage })));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage })));

const PageLoader: React.FC = () => (
  <div className="p-8 flex items-center justify-center min-h-[50vh]">
    <div className="w-9 h-9 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
  </div>
);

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
        <Suspense fallback={<PageLoader />}>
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
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
