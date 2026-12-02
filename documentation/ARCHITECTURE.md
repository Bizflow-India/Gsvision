# GS Vision – CCTV Dealer, Product Lot & Warranty Management System
## Architectural Design & Technical Specification

### 1. Executive Summary
**GS Vision** is an internal enterprise management system engineered specifically for CCTV equipment manufacturers and wholesale distributors. The system operates as a unified company administrative hub governing bulk allocations to authorized dealers, establishing cryptographically verified warranty terms per product lot, generating high-density common QR stickers for physical retail cartons, orchestrating warranty inspection & repair claims, and providing a public zero-authentication verification scanner for field technicians and box recipients.

> [!IMPORTANT]
> **Internal Company Management Software**: This platform is used exclusively by GS Vision company personnel and authorized administrators (`ROLE_SUPER_ADMIN` and `ROLE_ADMIN`). There is **no dealer authentication portal** and dealers do not log in. Dealers are business records managed internally by company administrators.

---

### 2. Core Invariants & Business Logic

1. **Lot-Centric Bulk Distribution**:
   - Products are manufactured and sold to dealers in **Lots** (e.g. 100, 200, 300 units).
   - Each lot is assigned **exactly ONE common QR Code** encoding a secure, non-guessable random token.
   - Individual product units do not carry individual QR codes; the common QR on the carton or shipping crate identifies the whole lot.

2. **Immutable Warranty Date Derivation**:
   - Warranty terms: **1 Year, 2 Years, or 3 Years** selected per lot.
   - Calculation formula executed on server in `Asia/Kolkata` timezone:
     $$\text{Warranty Expiry Date} = \text{Sale Date} + \text{Warranty Duration (Years)} - 1 \text{ Day}$$
   - Example (1 Year): `2026-11-26` $\rightarrow$ `2027-11-25`.
   - Example (2 Years): `2026-11-26` $\rightarrow$ `2028-11-25`.
   - Example (3 Years): `2026-11-26` $\rightarrow$ `2029-11-25`.

3. **Dynamic Warranty Status Engine**:
   - `ACTIVE`: Current date is before or on expiry date and outside threshold.
   - `EXPIRING_SOON`: Current date is within configurable threshold (default 30 days) of expiry.
   - `EXPIRED`: Current date is strictly after expiry date.
   - `VOID`: Explicitly cancelled by Company Admin with logged audit rationale.

4. **Internal Claim Management Workflow**:
   - Company admins manage and log warranty claims against any active allocated lot on behalf of dealers.
   - Claimed quantity must be $\ge 1$ and $\le$ lot quantity.
   - Cumulative active claimed units cannot exceed the lot's initial allocated quantity.
   - Admin reviews, updates status (`SUBMITTED`, `UNDER_REVIEW`, `APPROVED`, `IN_REPAIR`, `RESOLVED`, `REJECTED`), and records resolution remarks.

---

### 3. Architecture Overview

```mermaid
flowchart TD
    Client["Company Admin SPA (React 18 + Vite + TypeScript)"] --> Gateway["REST API Gate (/api)"]
    PublicUser["Public Smartphone Scanner (/scan/:qrToken)"] --> Gateway
    Gateway --> Security["Spring Security + FirebaseAuthFilter"]
    Security --> Controller["Controllers (Admin, Public, Auth)"]
    Controller --> Service["Service Layer (LotService, WarrantyService, ClaimService, DealerService)"]
    Service --> ZXing["ZXing QR Engine (PNG & Base64 Data URL)"]
    Service --> Repo["Firestore Repositories"]
    Repo --> Firestore[("Google Cloud Firestore: gsvision-120e5")]
```

---

### 4. Firestore Document Collections

| Collection | Key Fields | Description |
|---|---|---|
| `dealers` | `dealerId`, `dealerCode`, `companyName`, `email`, `mobile`, `gstNumber`, `accountStatus` | Wholesale dealer partner business records (no credentials) |
| `products` | `productId`, `productCode`, `name`, `category`, `modelNumber`, `specifications` | CCTV cameras, NVRs, DVRs catalog |
| `lots` | `lotId`, `lotNumber`, `dealerId`, `productId`, `quantity`, `saleDate`, `warrantyExpiryDate`, `qrToken`, `qrCodeDataUrl` | Bulk allocations with common QR |
| `warranty_claims` | `claimId`, `claimNumber`, `lotId`, `dealerId`, `claimedQuantity`, `defectCategory`, `status`, `adminRemarks` | Defect reports & RMA tracking managed by admin |
| `activity_logs` | `logId`, `action`, `entityType`, `performedBy`, `description`, `timestamp` | Audit trail of all modifications |
| `system_settings` | `companyName`, `supportEmail`, `supportPhone`, `expiringSoonThresholdDays` | Global enterprise configurations |
| `users` | `uid`, `email`, `role` (`SUPER_ADMIN` / `ADMIN`), `name`, `active` | Internal company administrator accounts |

---

### 5. Physical Carton Sticker Standard
- **Format Dimensions**: 2.5 inches wide $\times$ 2.0 inches high.
- **Visual Structure**:
  - GS Vision Enterprise header & live status badge.
  - Human-readable Lot Number (`GS-LOT-YYYYMM-XXXX`).
  - CCTV Product Model and Name.
  - Dealer Company Name & Allocated Quantity.
  - 350x350 High-Contrast ZXing QR Code.
  - Sale Date & Expiry Date footer.
- **Physical Output**: Direct print and high-res PNG download support.
