# GS Vision – REST API Specification

### Base URL: `/api`

---

## 1. Public Endpoints (No Authentication Required)

### `GET /api/public/lot/{qrToken}`
* **Purpose**: Resolves lot details when a physical carton QR code is scanned by any smartphone camera.
* **Response**:
```json
{
  "success": true,
  "message": "Lot details retrieved successfully",
  "data": {
    "lotNumber": "GS-LOT-202611-0001",
    "productId": "PRD-5001",
    "productName": "GS 4K Ultra HD Dome IP Camera",
    "productModel": "GS-D4K-PRO",
    "dealerName": "Sharma Security Solutions",
    "lotQuantity": 200,
    "saleDate": "2026-11-26",
    "warrantyStartDate": "2026-11-26",
    "warrantyExpiryDate": "2028-11-25",
    "warrantyDurationYears": 2,
    "warrantyStatus": "ACTIVE",
    "daysRemaining": 729,
    "companyName": "GS Vision",
    "supportPhone": "+91 98765 43210",
    "supportEmail": "support@gsvision.com"
  }
}
```

### `GET /api/public/lot/{qrToken}/qr-image`
* **Purpose**: Streams raw PNG bytes (`Content-Type: image/png`) of the lot QR code sticker for downloading or printing.

---

## 2. Authentication & Admin Setup

### `GET /api/auth/setup-status`
* **Purpose**: Checks whether the first company Super Admin has already been initialized.
* **Response**:
```json
{
  "success": true,
  "message": "Setup status retrieved",
  "data": {
    "setupRequired": false,
    "adminCount": 1
  }
}
```

### `POST /api/auth/setup-admin`
* **Purpose**: Initial bootstrap creation of the primary Super Admin when `setupRequired` is true.
* **Body**: `{"email": "admin@gsvision.com", "password": "...", "name": "GS Vision Administrator", "secretKey": "..."}`

### `GET /api/auth/me`
* **Headers**: `Authorization: Bearer <Firebase_ID_Token>`
* **Purpose**: Retrieves currently authenticated company administrator profile and assigned role (`SUPER_ADMIN` or `ADMIN`).

---

## 3. Company Admin Endpoints (`hasAnyRole('SUPER_ADMIN', 'ADMIN')`)

### Dealers Management
* `GET /api/admin/dealers?search=&status=` – Search and filter wholesale dealer records
* `GET /api/admin/dealers/{id}` – View dealer business profile
* `POST /api/admin/dealers` – Register new dealer record (no login credentials required)
* `PUT /api/admin/dealers/{id}` – Edit dealer business profile
* `PATCH /api/admin/dealers/{id}/status?active=true` – Activate / Deactivate dealer
* `GET /api/admin/dealers/{id}/lots` – View dealer allocation history
* `GET /api/admin/dealers/{id}/claims` – View dealer defect claim history

### Products Catalog
* `GET /api/admin/products?category=&active=&search=` – List CCTV products catalog
* `GET /api/admin/products/{id}` – View CCTV model specifications
* `POST /api/admin/products` – Add new CCTV product model
* `PUT /api/admin/products/{id}` – Edit CCTV product details
* `PATCH /api/admin/products/{id}/status?active=true` – Toggle product catalog status

### Lot Management & Common QR Codes
* `GET /api/admin/lots?search=&dealerId=&productId=&status=` – Search allocated lots
* `GET /api/admin/lots/{id}` – View lot details and warranty status
* `POST /api/admin/lots` – Create lot allocation, calculate warranty dates, and generate common QR code
  * Payload:
  ```json
  {
    "dealerId": "DLR-1001",
    "productId": "PRD-5001",
    "quantity": 200,
    "saleDate": "2026-11-26",
    "warrantyDurationYears": 2,
    "invoiceNumber": "INV-2026-0891",
    "notes": "Festive season bulk allocation"
  }
  ```
* `PATCH /api/admin/lots/{id}/void?reason=...` – Void warranty with audit explanation
* `GET /api/admin/lots/{id}/qr-image` – Stream PNG QR sticker image

### Warranty Claims Management
* `GET /api/admin/claims?status=&dealerId=&search=` – List defect claims
* `GET /api/admin/claims/{id}` – Detailed claim inspection
* `POST /api/admin/claims` – Company admin lodges claim on behalf of a dealer against an allocated lot
  * Payload:
  ```json
  {
    "lotId": "lot-12345",
    "claimedQuantity": 2,
    "defectCategory": "SENSOR_FAILURE",
    "issueDescription": "Sensor color artifacts during night IR operation",
    "contactPerson": "Vikram Mehta",
    "contactPhone": "+91 98765 43210",
    "contactEmail": "dealer@apexsecurity.in"
  }
  ```
* `PATCH /api/admin/claims/{id}/status` – Update lifecycle status (`SUBMITTED`, `UNDER_REVIEW`, `APPROVED`, `IN_REPAIR`, `RESOLVED`, `REJECTED`) with remarks

### Dashboard, Reports & Audit
* `GET /api/admin/dashboard/stats` – Aggregated business metrics, counts, and recent allocations
* `GET /api/admin/activity-logs?limit=100` – Immutable audit trail
* `GET /api/admin/settings` – System parameters and warranty threshold days
* `PUT /api/admin/settings` – Update company settings
* `GET /api/admin/reports/lots/csv` – Stream Lots CSV report
* `GET /api/admin/reports/dealers/csv` – Stream Dealers CSV report
* `GET /api/admin/reports/claims/csv` – Stream Claims CSV report
