# GS Vision / GS Computer – QR-Based Product Warranty & Claim Management System
## Development Progress & Architectural Tracker

### 1. Architectural Transformation & Invariants Verified
- **Strict Invariant 1**: **One physical product unit = One unique Serial Number = One unique Box QR Code = Maximum ONE Warranty Claim**.
- **Strict Invariant 2**: 3-Level Duplicate Claim Defense enforced:
  - **Level 1 (React Frontend UI)**: Hides "Claim Warranty" button; displays prominent `WARRANTY ALREADY CLAIMED` badge, existing Claim ID, and status.
  - **Level 2 (Node.js Express API)**: Validates `findUnique({ where: { productUnitId } })`; rejects duplicates with `409 Conflict` returning existing Claim ID and status.
  - **Level 3 (PostgreSQL 17 Database)**: `productUnitId String @unique` on `warranty_claims` table; atomically blocks race conditions.
- **Strict Invariant 3**: Public QR code (`/warranty/:token`) strictly protects customer privacy; NEVER exposes customer name, mobile, email, address, or invoice.
- **Strict Invariant 4**: Physical unit retail box stickers rendered at standard 2.5" x 2" with direct print and PNG download capabilities.
- **Strict Invariant 5**: Replacement hardware creates a new physical unit (`ProductUnit`) with its own Serial Number and Box QR, linked to the original claim as `replacementUnitId`.
- **Strict Invariant 6**: Real-Time QR Scanner on `/warranty/track` auto-detects rear camera on mobile, extracts tokens safely, and navigates to the public warranty page with 0 customer PII exposure.

---

### 2. Implementation Status by Phase

| Phase | Milestone Description | Target Routes / Files | Status |
|---|---|---|---|
| **Phase 1** | Inspect existing codebase & document old warranty architecture | Analysis & Implementation Plan | ✅ Completed |
| **Phase 2** | Database architecture (`ProductUnit`, `WarrantyClaim`, `ServiceRecord`, etc.) | `backend/prisma/schema.prisma` | ✅ Applied & Synced |
| **Phase 3** | Data migration script (Migrated 3 legacy `registered_products` to `product_units`) | `backend/prisma/migrate_units.js` | ✅ Completed (100% Data Preserved) |
| **Phase 4** | Automatic individual QR Code generation & cryptographic 24-byte tokens | `backend/src/utils/qrHelper.js` | ✅ Completed |
| **Phase 5** | Admin Product Unit & Serial Management (Single & Bulk creation, mark sold) | `frontend/src/pages/admin/AdminProductUnitsPage.jsx` | ✅ Completed |
| **Phase 6** | QR Code & Box Sticker Hub (2.5"x2" Sticker preview, Print, Download PNG) | `frontend/src/pages/admin/AdminQrManagementPage.jsx` | ✅ Completed |
| **Phase 7** | Public mobile-first QR Warranty Page (Evaluates 5 dynamic statuses) | `frontend/src/pages/PublicWarrantyPage.jsx` (`/warranty/:token`) | ✅ Completed |
| **Phase 8** | First-Time Warranty Claim Form (Mandatory invoice upload, photo attachments) | Modal inside `/warranty/:token` | ✅ Completed |
| **Phase 9** | Strict 3-level duplicate claim prevention (`alreadyClaimed: true`, 409 Conflict) | DB Unique + Express API + React UI | ✅ Completed & Tested |
| **Phase 10** | Admin Warranty Claims Pipeline (9 workflow statuses, verification drawer) | `frontend/src/pages/admin/AdminWarrantyClaimsPage.jsx` | ✅ Completed |
| **Phase 11** | Service & Repair Management Module (multi-activity logs per claim) | `frontend/src/pages/admin/AdminServiceRecordsPage.jsx` | ✅ Completed |
| **Phase 12** | Public Customer Claim Tracking (Claim ID + Mobile verification, timeline) | `frontend/src/pages/PublicClaimTrackingPage.jsx` (`/warranty/track`) | ✅ Completed |
| **Phase 13** | Admin Navigation Replacement (6 dedicated modules in sidebar) | `frontend/src/components/admin/AdminLayout.jsx` | ✅ Completed |
| **Phase 14** | Complete 15-test automated regression verification suite | `scratch/run_15_business_tests.js` | ✅ 16/16 Tests PASSED |
| **Phase 15** | Real-time QR Code Camera Scanner on Tracking Page (`html5-qrcode`) | `frontend/src/components/common/QrScannerModal.jsx` | ✅ Completed & Verified |

---

### 3. Automated Test Suite Results (15/15 Requirements Passed)
- **TEST 1**: Unit 1 creation generates unique Serial Number and Box QR Code. (PASS)
- **TEST 2**: Unit 2 creation generates different Serial Number and different QR Code. (PASS)
- **TEST 3**: Public QR code scan correctly resolves Model and Serial Number. (PASS)
- **TEST 4**: Unsold unit scan displays `NOT_ACTIVATED` and blocks claim. (PASS)
- **TEST 5**: Active warranty scan displays `ACTIVE` with `CLAIM WARRANTY` button. (PASS)
- **TEST 6**: First claim submission generates unique `GS-WC-YYYY-XXXXX`. (PASS)
- **TEST 7**: Rescanning same QR displays `WARRANTY ALREADY CLAIMED` with previous Claim ID and hides form. (PASS)
- **TEST 8**: Duplicate claim attempt via API rejected with `409 Conflict` and existing Claim ID. (PASS)
- **TEST 9**: Simultaneous concurrent claim submissions handled atomically (1 created, 1 rejected). (PASS)
- **TEST 10**: Admin status update (`IN_REPAIR`) visible in real-time on customer tracking page. (PASS)
- **TEST 11**: Multi-activity service log records multiple repair activities under original claim. (PASS)
- **TEST 12**: Expired warranty blocks new claims and displays `WARRANTY EXPIRED`. (PASS)
- **TEST 13**: Replacement physical unit registered with new serial & QR linked to claim. (PASS)
- **TEST 14**: Unrecognized QR token returns `404 PRODUCT NOT FOUND`. (PASS)
- **TEST 15**: All 3 historical records verified preserved in `product_units`. (PASS)
