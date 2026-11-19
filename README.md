# GS Vision – Smart Vision, Smart Security
### Enterprise CCTV & Smart Security Products Web Platform

A complete, production-grade CCTV and Smart Security Products business website and management system for **GS Vision – Smart Vision, Smart Security**. Built with a modern React frontend inspired by **Hikvision India**'s corporate user experience, backed by a high-performance **Node.js/Express.js** REST API and a normalized **PostgreSQL** relational database managed with **Prisma ORM**.

---

## 🚀 Live Local Endpoints

- **Frontend Website**: [http://localhost:5173](http://localhost:5173)
- **Backend REST API**: [http://localhost:5000](http://localhost:5000)
- **API Health Check**: [http://localhost:5000/api/health](http://localhost:5000/api/health)
- **Admin Console**: [http://localhost:5173/admin/login](http://localhost:5173/admin/login)

---

## 🔐 Default Admin Credentials

- **Email**: `admin@gsvision.com`
- **Password**: `Admin@GsVision2026`
- **Role**: `SUPER_ADMIN`

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: React.js (Vite)
- **Styling**: Tailwind CSS v4, Inter typography
- **Icons**: Lucide React
- **Routing**: React Router DOM (v7)
- **HTTP Client**: Axios with JWT interceptors
- **Form Management**: React Hook Form

### Backend
- **Runtime**: Node.js & Express.js
- **ORM**: Prisma ORM (v6)
- **Authentication**: JWT (JSON Web Tokens) with `bcryptjs` password hashing
- **Security**: Rate limiting, CORS, input sanitization, error middleware
- **File Storage**: Local disk storage via Multer

### Database
- **Engine**: PostgreSQL 17 / 18 (Local database: `gs_vision_db`)
- **Management**: Compatible with pgAdmin 4

---

## 📂 Project Architecture

```
gs-vision/
├── frontend/
│   ├── public/
│   │   ├── assets/            # GS Vision logos, banners, category & product images
│   │   ├── robots.txt         # SEO robots directives
│   │   └── sitemap.xml        # Search engine sitemap
│   └── src/
│       ├── components/
│       │   ├── common/        # EnquiryModal, WhatsAppFloat, Badge
│       │   ├── layout/        # TopBar, Header, MegaMenu, Footer, MobileNav, PublicLayout
│       │   ├── products/      # ProductCard
│       │   ├── sections/      # HeroBanner, TrustMetrics, CategoryGrid, FeaturedProducts, SolutionsOverview, WhyChooseUs, ContactCtaSection
│       │   └── admin/         # AdminLayout
│       ├── context/           # AuthContext, WebsiteContext
│       ├── pages/
│       │   ├── HomePage.jsx
│       │   ├── ProductsPage.jsx
│       │   ├── ProductDetailPage.jsx
│       │   ├── SolutionsPage.jsx
│       │   ├── SolutionDetailPage.jsx
│       │   ├── AboutPage.jsx
│       │   ├── ContactPage.jsx
│       │   └── admin/
│       │       ├── AdminLoginPage.jsx
│       │       ├── AdminDashboardPage.jsx
│       │       ├── AdminProductsPage.jsx
│       │       ├── AdminCategoriesPage.jsx
│       │       ├── AdminEnquiriesPage.jsx
│       │       └── AdminSettingsPage.jsx
│       ├── routes/            # AppRoutes.jsx, ProtectedRoute.jsx
│       ├── services/          # api.js
│       ├── index.css
│       └── App.jsx
│
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma      # Normalized Prisma schema (12 models)
│   │   └── seed.js            # GS Vision seed script
│   ├── uploads/               # Local media storage
│   ├── src/
│   │   ├── config/            # db.js (Prisma Client)
│   │   ├── controllers/       # auth, category, product, solution, enquiry, settings
│   │   ├── middleware/        # authMiddleware, uploadMiddleware, errorHandler
│   │   ├── routes/            # auth, category, product, solution, enquiry, settings, uploads
│   │   └── server.js          # Express entrypoint
│   ├── ensure_db.js           # Database auto-creation utility
│   ├── test_api.js            # 12-test automated verification suite
│   ├── .env                   # Local configuration
│   └── .env.example
│
├── DEVELOPMENT_PROGRESS.md    # Phased progress report
├── README.md
└── .gitignore
```

---

## ⚙️ Quick Start (Single Command)

You can run both Frontend and Backend concurrently with a single command from the root directory:

```bash
# In the project root (Gs computer):
npm run dev
```

This automatically starts:
- **Backend API Server**: [http://localhost:5000](http://localhost:5000)
- **Frontend Web App**: [http://localhost:5173](http://localhost:5173)

---

## ⚙️ Separate Setup & Manual Execution

### 1. Database Configuration
Ensure PostgreSQL service is running locally on your computer.
Check `backend/.env`:
```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5433/gs_vision_db"
JWT_SECRET="gs_vision_jwt_super_secure_secret_2026_smart_security"
PORT=5000
FRONTEND_URL="http://localhost:5173"
NODE_ENV="development"
```
*(Note: If your local PostgreSQL is on port 5432, update `localhost:5433` to `localhost:5432`).*

To create the database and seed verified products:
```bash
cd backend
node ensure_db.js
npx prisma db push
node prisma/seed.js
```

### 2. Run Backend Individually
```bash
cd backend
npm run dev
```

### 3. Run Frontend Individually
```bash
cd frontend
npm run dev
```

Visit [http://localhost:5173](http://localhost:5173) in your browser.

---

## 📡 REST API Documentation

### Public Endpoints
- `GET /api/health` - System health and database connectivity
- `GET /api/categories` - Fetch all active product categories with product counts
- `GET /api/categories/:slug` - Category details and products
- `GET /api/products` - Filter, search, and paginate products (`?category=...&search=...&featured=true&sort=...`)
- `GET /api/products/:slug` - Full product details, technical specifications, and related products
- `GET /api/solutions` - All industry security solutions
- `GET /api/solutions/:slug` - Industry solution details and recommended equipment
- `GET /api/settings` - Corporate contact info, working hours, address, and hero banners
- `POST /api/enquiries/product` - Submit a product quotation request
- `POST /api/enquiries/contact` - Submit a general contact enquiry

### Admin Protected Endpoints (Requires `Authorization: Bearer <TOKEN>`)
- `POST /api/auth/login` - Admin login with email and password
- `GET /api/auth/me` - Authenticated admin profile
- `GET /api/settings/dashboard-stats` - Real-time counts of products, categories, solutions, and pending enquiries
- `POST /api/products` - Create new product with model number & dynamic specs
- `PUT /api/products/:id` - Edit product specifications, images, and visibility
- `DELETE /api/products/:id` - Delete product
- `POST /api/categories` - Create new category
- `PUT /api/categories/:id` - Update category details
- `DELETE /api/categories/:id` - Delete category (protected against orphan products)
- `GET /api/enquiries` - View product quotations and customer contact messages
- `PUT /api/enquiries/:id/status` - Update enquiry status (`NEW`, `CONTACTED`, `QUOTED`, `CLOSED`)
- `DELETE /api/enquiries/:id` - Delete enquiry record
- `PUT /api/settings` - Update corporate phone, email, address, and working hours
- `POST /api/settings/banners` - Add new hero carousel banner
- `DELETE /api/settings/banners/:id` - Delete hero banner
- `POST /api/uploads/single` - Upload product images or PDF datasheets

---

## 🧪 Automated Testing

Run the automated backend test suite:
```bash
cd backend
node test_api.js
```
This tests all 12 core API routes, ensuring end-to-end database connectivity, authentication, and persistence.
