# GS Vision – User Operating Manual
## Internal Company Management Software

---

## 1. Getting Started

GS Vision is an internal enterprise management platform used exclusively by GS Vision company personnel and authorized administrators.

The application is structured into two main surfaces:
1. **Company Administration Portal** (Requires Company Admin Login): Full operational control over wholesale dealers, CCTV products, bulk lot allocations, common QR codes, warranty lifecycle tracking, warranty claims, and reporting.
2. **Public QR Code Scanner** (No Login Required): Instant carton sticker verification for warehouse staff, logistics handlers, and retail recipients.

---

## 2. Authentication & Admin Setup

1. **Company Login Page**:
   - Access the portal at `/login`.
   - Enter your company administrator email (e.g., `admin@gsvision.com`) and secure password.
   - Use the toggle to show/hide your password.
   - Optional: Check "Remember Email" to conveniently retain your email address on the browser.
2. **First-Time Super Admin Setup**:
   - If no administrator accounts exist, the portal displays a secure "System Initialization Required" prompt.
   - Provide the initial administrator credentials and system bootstrap secret key to initialize the root Super Admin account.

---

## 3. Core Company Admin Modules

The left navigation sidebar provides one-click access to all 12 operational modules:

### Module 1: Dashboard (`/admin/dashboard`)
- High-level business overview with real-time KPI cards:
  - Total Authorized Dealers
  - Active CCTV Products in Catalog
  - Total Lots Allocated & Total Hardware Units Distributed
  - Active Warranties & Units Expiring Soon
  - Warranty Claims Pipeline Summary
- Quick Action shortcuts and recent allocation activity.

### Module 2: Dealer Management (`/admin/dealers`)
- Maintain internal business records for all wholesale dealer partners:
  - Add new dealer profiles (Company Name, Contact Person, Email, Mobile, GST Number, Physical Address).
  - Search by dealer code, firm name, contact person, or location.
  - View comprehensive dealer history: allocated lots, received unit counts, and claim history.
  - Toggle dealer account status (Active / Inactive).
  - Export dealers database to CSV.
- *Note: Dealer records do not contain login credentials. Dealers do not have portal access.*

### Module 3: Product Management (`/admin/products`)
- Manage GS Vision CCTV hardware product lines:
  - Dome Cameras, Bullet Cameras, PTZ Cameras, NVRs, DVRs, and Accessories.
  - Model numbers, resolution, sensor specifications, and default warranty durations.
  - Activate or deactivate catalog products.

### Module 4: Lot Management (`/admin/lots`)
- Create new bulk product lot allocations to authorized dealers.
- For each allocation, select:
  1. Target Authorized Dealer
  2. CCTV Product Model
  3. Lot Quantity (e.g. 100, 200, 500 units)
  4. Sale Date (defaults to today)
  5. Warranty Duration: **1 Year, 2 Years, or 3 Years**
- The system automatically calculates the exact expiry date:
  $$\text{Expiry Date} = \text{Sale Date} + \text{Warranty Years} - 1 \text{ Day}$$
- Atomically generates **ONE common QR code** for the entire lot.
- Instant 2.5" x 2" physical carton sticker preview, print dialog, and high-res PNG download.

### Module 5: QR Code Management (`/admin/qr-codes`)
- Dedicated hub for managing all carton QR codes:
  - Search lots by QR token, lot number, dealer, or product.
  - Live QR code thumbnail previews.
  - One-click sticker modal with direct thermal printer layout.
  - Download high-contrast PNG stickers for carton printing.

### Module 6: Warranty Management (`/admin/warranties`)
- Monitor warranty health across all distributed hardware:
  - Dynamic status filtering: `ACTIVE`, `EXPIRING_SOON`, `EXPIRED`, `VOID`.
  - Configurable expiration alert threshold (default: 30 days).
  - Void warranty function with mandatory internal justification notes.
  - Export complete warranty register to CSV.

### Module 7: Warranty Claims (`/admin/claims`)
- Defect claim pipeline and RMA management:
  - **File New Claim**: Company admins can record new defect reports on behalf of dealers against any allocated lot.
  - **Review Claims**: Inspect claimed quantity, defect category, and symptoms description.
  - **Lifecycle Updates**: Advance claims through `SUBMITTED` $\rightarrow$ `UNDER_REVIEW` $\rightarrow$ `APPROVED` $\rightarrow$ `IN_REPAIR` $\rightarrow$ `RESOLVED` or `REJECTED`.
  - Add internal resolution remarks and RMA tracking notes.
  - Export claims pipeline to CSV.

### Module 8: Reports & Analytics (`/admin/reports`)
- Comprehensive business intelligence:
  - Dealer allocation rankings and volume analysis.
  - Product distribution breakdown by hardware category.
  - Warranty status distributions and upcoming expiries.
  - One-click CSV report downloads for Lots, Dealers, and Claims.

### Module 9: Activity Logs (`/admin/logs`)
- Complete audit trail of system events:
  - Creation of lots, dealer modifications, status transitions, and warranty cancellations.
  - Records timestamp, user identity, action category, and detailed descriptions.

### Module 10: System Settings (`/admin/settings`)
- Global system parameters:
  - Company branding (Company Name, Support Email, Support Phone).
  - Warranty "Expiring Soon" threshold in days.
  - Notification and default warranty preferences.

### Module 11: My Profile (`/admin/profile`)
- View authenticated company administrator details:
  - Administrator Name, Email, and System Role (`SUPER_ADMIN` / `ADMIN`).
  - Account status and security verification.

### Module 12: Logout
- Securely clears stored administrator tokens and session state, redirecting to the login screen.

---

## 4. Public QR Code Verification (`/scan/:qrToken`)

1. Anyone receiving a GS Vision shipment carton can scan the common QR code sticker using their mobile camera or barcode scanner.
2. The scanning page opens at `/scan/{qrToken}` without requiring login or authentication.
3. The page displays the verified lot verification card:
   - Lot Number & Product Model
   - Dealer Name
   - Total Lot Quantity
   - Sale Date & Warranty Expiry Date
   - Live Warranty Status (`ACTIVE`, `EXPIRING_SOON`, `EXPIRED`, `VOID`)
   - Company Support Contact Details
