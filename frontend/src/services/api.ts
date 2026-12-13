import axios, { AxiosRequestConfig } from 'axios';
import {
  ApiResponse,
  DashboardStats,
  Dealer,
  Lot,
  LotAllocationRequest,
  Product,
  ProductInventorySummary,
  ProductQrCode,
  PublicLotQr,
  QrGenerateRequest,
  QrScanValidateRequest,
  QrScanValidateResult,
  WarrantyClaim,
  ActivityLog,
  SystemSettings,
  UserAccount
} from '../types';

const rawApiBase = (import.meta as any).env?.VITE_API_BASE_URL as string | undefined;
const trimmedApiBase = rawApiBase?.trim().replace(/\/+$/, '');
const DIRECT_RENDER_ORIGIN = 'https://gsvision.onrender.com';
const DIRECT_RENDER_API = `${DIRECT_RENDER_ORIGIN}/api`;

const isLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const API_BASE = trimmedApiBase
  ? trimmedApiBase.endsWith('/api')
    ? trimmedApiBase
    : `${trimmedApiBase}/api`
  : isLocalHost
    ? '/api'
    : DIRECT_RENDER_API;

const api = axios.create({
  baseURL: API_BASE,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let lastWarmupAt = 0;
export const warmUpBackend = () => {
  if (typeof window === 'undefined' || isLocalHost) return;
  const now = Date.now();
  if (now - lastWarmupAt < 180_000) return;
  lastWarmupAt = now;
  fetch(`${DIRECT_RENDER_ORIGIN}/health`, { mode: 'no-cors', cache: 'no-store' }).catch(() => {});
};

// Trigger non-blocking Render wake-up immediately when app boots
warmUpBackend();

api.interceptors.request.use(async (config) => {
  const token = localStorage.getItem('gsvision_admin_token') || sessionStorage.getItem('gsvision_admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => Promise.reject(error));

// If same-origin Vercel proxy hits 502/504 during a Render cold start, retry once directly against Render
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config as (AxiosRequestConfig & { _retriedDirect?: boolean }) | undefined;
    const status = error?.response?.status;
    if (
      config &&
      !config._retriedDirect &&
      API_BASE === '/api' &&
      (status === 502 || status === 504 || error?.code === 'ECONNABORTED')
    ) {
      config._retriedDirect = true;
      return api.request({
        ...config,
        baseURL: DIRECT_RENDER_API,
        timeout: 60000,
      });
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  getMe: () => api.get<ApiResponse<UserAccount>>('/auth/me'),
  getSetupStatus: () => api.get<ApiResponse<{ setupRequired: boolean }>>('/auth/setup-status'),
  setupInitialAdmin: (data: { email: string; password: string; name?: string }) =>
    api.post<ApiResponse<any>>('/auth/setup-admin', data),
  login: (data: { email: string; password: string }) =>
    api.post<ApiResponse<{ token: string; user: UserAccount }>>('/auth/login', data),
};

export const publicApi = {
  getPublicLot: (qrToken: string) => api.get<ApiResponse<PublicLotQr>>(`/public/lot/${qrToken}`),
  getQrImageUrl: (qrToken: string) => `${API_BASE}/public/lot/${qrToken}/qr-image`,
};

export const qrInventoryApi = {
  generateQrs: (data: QrGenerateRequest) =>
    api.post<ApiResponse<ProductQrCode[]>>('/admin/qr-inventory/generate', data),
  getAllQrs: (search?: string, productId?: string, status?: string, limit = 500) =>
    api.get<ApiResponse<ProductQrCode[]>>('/admin/qr-inventory', { params: { search, productId, status, limit } }),
  getAvailableBatches: (productId?: string) =>
    api.get<ApiResponse<ProductQrCode[]>>('/admin/qr-inventory/available', { params: { productId } }),
  getInventoryByProduct: (search?: string, status?: string) =>
    api.get<ApiResponse<ProductInventorySummary[]>>('/admin/qr-inventory/by-product', { params: { search, status } }),
  getStats: () =>
    api.get<ApiResponse<{ totalGenerated: number; unallocated: number; allocated: number; voidCount: number; productDistribution?: Record<string, number> }>>('/admin/qr-inventory/stats'),
  validateScan: (data: QrScanValidateRequest) =>
    api.post<ApiResponse<QrScanValidateResult>>('/admin/qr-inventory/validate-scan', data),
  getQrById: (id: string) =>
    api.get<ApiResponse<ProductQrCode>>(`/admin/qr-inventory/${id}`),
  getQrByToken: (token: string) =>
    api.get<ApiResponse<ProductQrCode>>(`/admin/qr-inventory/token/${token}`),
  getQrDownloadUrl: (id: string, size = 400) =>
    `${API_BASE}/admin/qr-inventory/${id}/qr-image?size=${size}`,
};

export const adminApi = {
  // Dashboard & System
  getDashboardStats: () => api.get<ApiResponse<DashboardStats>>('/admin/dashboard/stats'),
  getActivityLogs: (limit = 100) => api.get<ApiResponse<ActivityLog[]>>(`/admin/activity-logs?limit=${limit}`),
  getSettings: () => api.get<ApiResponse<SystemSettings>>('/admin/settings'),
  updateSettings: (settings: Partial<SystemSettings>) => api.put<ApiResponse<SystemSettings>>('/admin/settings', settings),
  clearTestData: () => api.post<ApiResponse<string>>('/admin/system/clear-data'),

  // Dealers (Internal Company Management)
  getDealers: (search?: string, status?: string) =>
    api.get<ApiResponse<Dealer[]>>('/admin/dealers', { params: { search, status } }),
  getDealer: (id: string) => api.get<ApiResponse<Dealer>>(`/admin/dealers/${id}`),
  createDealer: (data: any) => api.post<ApiResponse<Dealer>>('/admin/dealers', data),
  updateDealer: (id: string, data: any) => api.put<ApiResponse<Dealer>>(`/admin/dealers/${id}`, data),
  toggleDealerStatus: (id: string, active: boolean) =>
    api.patch<ApiResponse<Dealer>>(`/admin/dealers/${id}/status`, null, { params: { active } }),
  getDealerLots: (id: string) => api.get<ApiResponse<Lot[]>>(`/admin/dealers/${id}/lots`),
  getDealerClaims: (id: string) => api.get<ApiResponse<WarrantyClaim[]>>(`/admin/dealers/${id}/claims`),

  // Products
  getProducts: (category?: string, active?: boolean, search?: string) =>
    api.get<ApiResponse<Product[]>>('/admin/products', { params: { category, active, search } }),
  getProduct: (id: string) => api.get<ApiResponse<Product>>(`/admin/products/${id}`),
  createProduct: (data: any) => api.post<ApiResponse<Product>>('/admin/products', data),
  updateProduct: (id: string, data: any) => api.put<ApiResponse<Product>>(`/admin/products/${id}`, data),
  toggleProductStatus: (id: string, active: boolean) =>
    api.patch<ApiResponse<Product>>(`/admin/products/${id}/status`, null, { params: { active } }),

  // Lots & Common QR Codes
  getLots: (search?: string, dealerId?: string, productId?: string, status?: string) =>
    api.get<ApiResponse<Lot[]>>('/admin/lots', { params: { search, dealerId, productId, status } }),
  getLot: (id: string) => api.get<ApiResponse<Lot>>(`/admin/lots/${id}`),
  createLot: (data: any) => api.post<ApiResponse<Lot>>('/admin/lots', data),
  allocateLot: (data: LotAllocationRequest) => api.post<ApiResponse<Lot>>('/admin/lots/allocate', data),
  voidLot: (id: string, reason: string) =>
    api.patch<ApiResponse<Lot>>(`/admin/lots/${id}/void`, null, { params: { reason } }),
  getLotQrDownloadUrl: (id: string) => `${API_BASE}/admin/lots/${id}/qr-image`,

  // Warranty Claims
  getClaims: (status?: string, dealerId?: string, search?: string) =>
    api.get<ApiResponse<WarrantyClaim[]>>('/admin/claims', { params: { status, dealerId, search } }),
  getClaim: (id: string) => api.get<ApiResponse<WarrantyClaim>>(`/admin/claims/${id}`),
  createClaim: (data: any) => api.post<ApiResponse<WarrantyClaim>>('/admin/claims', data),
  updateClaimStatus: (id: string, data: { status: string; adminRemarks?: string; rejectionReason?: string }) =>
    api.patch<ApiResponse<WarrantyClaim>>(`/admin/claims/${id}/status`, data),

  // Reports
  exportLotsCsvUrl: () => {
    const token = localStorage.getItem('gsvision_admin_token') || sessionStorage.getItem('gsvision_admin_token');
    return token ? `${API_BASE}/admin/reports/lots/csv?token=${encodeURIComponent(token)}` : `${API_BASE}/admin/reports/lots/csv`;
  },
  exportDealersCsvUrl: () => {
    const token = localStorage.getItem('gsvision_admin_token') || sessionStorage.getItem('gsvision_admin_token');
    return token ? `${API_BASE}/admin/reports/dealers/csv?token=${encodeURIComponent(token)}` : `${API_BASE}/admin/reports/dealers/csv`;
  },
  exportClaimsCsvUrl: () => {
    const token = localStorage.getItem('gsvision_admin_token') || sessionStorage.getItem('gsvision_admin_token');
    return token ? `${API_BASE}/admin/reports/claims/csv?token=${encodeURIComponent(token)}` : `${API_BASE}/admin/reports/claims/csv`;
  },
  downloadCsv: async (url: string, filename: string) => {
    const response = await api.get(url, { responseType: 'blob' });
    const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(downloadUrl);
  },
  exportLotsCsv: () => adminApi.downloadCsv('/admin/reports/lots/csv', `GS_Vision_Lots_${new Date().toISOString().split('T')[0]}.csv`),
  exportDealersCsv: () => adminApi.downloadCsv('/admin/reports/dealers/csv', `GS_Vision_Dealers_${new Date().toISOString().split('T')[0]}.csv`),
  exportClaimsCsv: () => adminApi.downloadCsv('/admin/reports/claims/csv', `GS_Vision_Claims_${new Date().toISOString().split('T')[0]}.csv`),
};

export default api;
