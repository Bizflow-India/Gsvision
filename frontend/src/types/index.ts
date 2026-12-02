export interface Dealer {
  dealerId: string;
  dealerCode: string;
  name: string;
  companyName: string;
  email: string;
  mobile: string;
  gstNumber?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  accountStatus: 'ACTIVE' | 'INACTIVE';
  totalLotsAllocated: number;
  totalUnitsReceived: number;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  productId: string;
  productCode: string;
  name: string;
  category: string;
  modelNumber: string;
  description?: string;
  specifications?: Record<string, string>;
  imageUrl?: string;
  defaultWarrantyYears: number;
  active: boolean;
  totalLotsCreated: number;
  totalUnitsSold: number;
  createdAt: string;
  updatedAt: string;
}

export interface Lot {
  lotId: string;
  lotNumber: string;
  dealerId: string;
  dealerName: string;
  dealerPhone?: string;
  productId: string;
  productName: string;
  productModel: string;
  quantity: number;
  saleDate: string;
  allocationDate?: string;
  warrantyDurationYears: number;
  warrantyStartDate: string;
  warrantyExpiryDate: string;
  warrantyStatus: 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'VOID';
  qrToken: string;
  batchQrId?: string;
  batchQrToken?: string;
  qrCodeDataUrl: string;
  qrIds?: string[];
  qrTokens?: string[];
  notes?: string;
  invoiceNumber?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductQrCode {
  qrId: string;
  qrToken: string;
  productId: string;
  productName: string;
  productModel: string;
  qrCodeDataUrl: string;
  totalQuantity?: number;
  allocatedQuantity?: number;
  availableQuantity?: number;
  status: 'UNALLOCATED' | 'PARTIALLY_ALLOCATED' | 'FULLY_ALLOCATED' | 'ALLOCATED' | 'VOID';
  batchId?: string;
  notes?: string;
  dealerId?: string;
  dealerName?: string;
  lotId?: string;
  lotNumber?: string;
  allocationDate?: string;
  warrantyDurationYears?: number;
  warrantyStartDate?: string;
  warrantyExpiryDate?: string;
  warrantyStatus?: 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'VOID';
  createdAt: string;
  updatedAt?: string;
  allocatedAt?: string;
  createdBy?: string;
}

export interface ProductInventorySummary {
  productId: string;
  productCode?: string;
  productName: string;
  productModel: string;
  category?: string;
  imageUrl?: string;
  defaultWarrantyYears?: number;
  commonQrId?: string;
  commonQrToken?: string;
  commonQrDataUrl?: string;
  primaryBatchId?: string;
  totalQuantity: number;
  allocatedQuantity: number;
  availableQuantity: number;
  allocationPercentage: number;
  status: 'UNALLOCATED' | 'PARTIALLY_ALLOCATED' | 'ALLOCATED' | 'NOT_GENERATED';
  batchCount: number;
  batches: ProductQrCode[];
  lastGeneratedAt?: string;
}

export interface ProductWarranty {
  warrantyId: string;
  qrId: string;
  qrToken: string;
  batchQrId?: string;
  batchQrToken?: string;
  productId: string;
  productName: string;
  productModel: string;
  dealerId: string;
  dealerName: string;
  lotId: string;
  lotNumber: string;
  quantity?: number;
  allocationDate: string;
  warrantyDurationYears: number;
  warrantyStartDate: string;
  warrantyExpiryDate: string;
  warrantyStatus: 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'VOID';
  createdAt: string;
  updatedAt?: string;
}

export interface QrGenerateRequest {
  productId: string;
  quantity: number;
  batchNotes?: string;
}

export interface QrScanValidateRequest {
  qrToken?: string;
  scannedCode?: string;
  expectedProductId?: string;
  expectedBatchQrId?: string;
}

export interface QrScanValidateResult {
  valid: boolean;
  qrCode?: ProductQrCode;
  qr?: ProductQrCode;
  error?: string;
  batchQrId?: string;
  productModel?: string;
  totalQuantity?: number;
  allocatedQuantity?: number;
  availableQuantity?: number;
}

export interface LotAllocationRequest {
  dealerId: string;
  productId: string;
  quantity: number;
  warrantyDurationYears: number;
  allocationDate: string;
  batchQrId?: string;
  batchQrToken?: string;
  scannedCount?: number;
  scannedQrTokens?: string[];
  manualAdjustmentReason?: string;
  invoiceNumber?: string;
  notes?: string;
}

export interface WarrantyClaim {
  claimId: string;
  claimNumber: string;
  lotId: string;
  lotNumber: string;
  qrId?: string;
  qrToken?: string;
  warrantyId?: string;
  dealerId: string;
  dealerName: string;
  productId: string;
  productName: string;
  claimedQuantity: number;
  defectCategory: string;
  issueDescription: string;
  supportingImages?: string[];
  contactPerson?: string;
  contactPhone?: string;
  contactEmail?: string;
  status: 'SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'IN_REPAIR' | 'RESOLVED';
  adminRemarks?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export interface PublicLotQr {
  qrId?: string;
  status?: 'UNALLOCATED' | 'ALLOCATED';
  lotNumber: string;
  productId: string;
  productName: string;
  productModel: string;
  dealerName: string;
  lotQuantity: number;
  saleDate?: string;
  warrantyStartDate?: string;
  warrantyExpiryDate?: string;
  warrantyDurationYears: number;
  warrantyStatus: 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'VOID' | 'NOT_STARTED';
  daysRemaining: number;
  companyName: string;
  supportPhone: string;
  supportEmail: string;
}

export interface ActivityLog {
  logId: string;
  action: string;
  entityType: string;
  entityId: string;
  performedBy: string;
  description: string;
  details?: Record<string, any>;
  timestamp: string;
}

export interface SystemSettings {
  id: string;
  companyName: string;
  supportEmail: string;
  supportPhone: string;
  companyAddress: string;
  defaultWarrantyYears: number;
  expiringSoonThresholdDays: number;
  scanBaseUrl: string;
}

export interface DashboardStats {
  totalDealers: number;
  activeDealers: number;
  totalProducts: number;
  totalLots: number;
  totalUnitsAllocated: number;
  activeWarranties: number;
  expiringSoonWarranties: number;
  expiredWarranties: number;
  voidWarranties: number;
  totalBatches?: number;
  totalUnitsGenerated?: number;
  totalAllocatedUnits?: number;
  totalAvailableUnits?: number;
  totalQrCodesGenerated?: number;
  totalQrCodesUnallocated?: number;
  totalQrCodesAllocated?: number;
  pendingClaims: number;
  approvedClaims: number;
  rejectedClaims: number;
  inRepairClaims: number;
  resolvedClaims: number;
  recentLots: Lot[];
  recentClaims: WarrantyClaim[];
  recentActivities: ActivityLog[];
  warrantyStatusDistribution: Record<string, number>;
  topDealersByUnits: Record<string, number>;
  monthlyLotAllocation: Record<string, number>;
}

export interface UserAccount {
  uid: string;
  email: string;
  name: string;
  role: 'SUPER_ADMIN' | 'ADMIN';
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}
