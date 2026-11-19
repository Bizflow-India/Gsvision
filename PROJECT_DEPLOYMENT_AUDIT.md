# GS COMPUTER / GS VISION – VERCEL DEPLOYMENT & ARCHITECTURE AUDIT

**Audit Date:** November 19, 2026  
**Auditor:** Senior Full-Stack Developer & Vercel Deployment Specialist  
**Repository:** https://github.com/Tanmayhase90/GsComputer (Branch: `main`)  
**Frontend Deployment:** https://gs-computer-eosin.vercel.app (Project: `gs-computer`)  
**Backend Deployment:** https://gs-computer-backend.vercel.app (Project: `gs-computer-backend`)  

---

## 1. EXECUTIVE SUMMARY & EXISTING ARCHITECTURE

GS Computer / GS Vision is a full-stack security and CCTV camera e-commerce and warranty management application.

### Monorepo Structure
```
GsComputer/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # PostgreSQL models (ProductUnit, WarrantyClaim, etc.)
│   │   ├── seed.js                # Database seeder
│   │   └── migrations/
│   ├── src/
│   │   ├── config/db.js           # Prisma client initialization
│   │   ├── controllers/           # API controllers
│   │   ├── middleware/            # Auth, CORS, uploads, rate-limit, error handler
│   │   ├── routes/                # Express REST routers
│   │   ├── utils/                 # QR generator, token hashing, crypto helpers
│   │   └── server.js              # Express app initialization and HTTP listen
│   ├── uploads/                   # Local uploads directory
│   ├── .env                       # Local secrets (ignored in git)
│   ├── .env.example               # Template environment configuration
│   └── package.json               # Backend dependencies and scripts
├── frontend/
│   ├── src/
│   │   ├── components/            # UI components (QR scanner, modal, admin layout)
│   │   ├── context/               # AuthContext
│   │   ├── pages/                 # Public pages and Admin modules
│   │   ├── routes/                # AppRoutes (React Router v7)
│   │   └── services/api.js        # Axios instance
│   ├── vite.config.js             # Vite configuration with Tailwind CSS v4
│   └── package.json               # Frontend dependencies and scripts
└── package.json                   # Root monorepo workspace orchestration
```

---

## 2. PRODUCTION ERROR ROOT CAUSE ANALYSIS

### Error Observed
```
500: FUNCTION_INVOCATION_FAILED
Runtime Logs: PrismaClientInitializationError
"Prisma has detected that this project was built on Vercel, which caches dependencies.
This leads to an outdated Prisma Client because Prisma's auto-generation isn't triggered."
Origin: backend/src/config/db.js
Prisma Version: 6.4.1
```

### Root Cause 1: Missing Vercel Build Script for Prisma Generation
* In commit `667aec6`, `"postinstall": "prisma generate"` was added to `backend/package.json`.
* While `postinstall` runs on `npm install`, Vercel caches `node_modules` across builds. If dependencies do not change, `npm install` is skipped or cached, and `postinstall` does not run.
* Vercel's build pipeline specifically looks for `"vercel-build"` in `scripts`. If absent, Vercel executes no build step for Node.js projects, leaving the query engine ungenerated or out of sync with the runtime.

### Root Cause 2: Missing Binary Targets in `schema.prisma`
* `backend/prisma/schema.prisma` currently specifies:
  ```prisma
  generator client {
    provider = "prisma-client-js"
  }
  ```
* On Windows (local development), Prisma compiles for `windows`. On Vercel, the serverless execution environment runs on Amazon Linux (AWS Lambda, `rhel-openssl-3.0.x`).
* Without `binaryTargets = ["native", "rhel-openssl-3.0.x", "debian-openssl-3.0.x"]`, the generated client does not bundle the Linux query engine binary required by Vercel serverless functions.

### Root Cause 3: Express `app.listen()` Inside Serverless Runtime
* `backend/src/server.js` ends with:
  ```javascript
  const server = app.listen(PORT, () => { ... });
  ```
* In Vercel Serverless Functions, there is no open TCP port. Calling `app.listen()` inside a Lambda invocation either fails or holds the event loop open indefinitely, exceeding Vercel's execution timeout (10s default) and producing `500 FUNCTION_INVOCATION_FAILED`.
* The Express `app` must be exported without invoking `app.listen()` in a serverless environment.

### Root Cause 4: Multiple Direct `new PrismaClient()` Instances
* In `backend/src/controllers/`:
  - `productUnitController.js`: `const prisma = new PrismaClient();`
  - `publicWarrantyController.js`: `const prisma = new PrismaClient();`
  - `adminWarrantyClaimController.js`: `const prisma = new PrismaClient();`
  - `serviceRecordController.js`: `const prisma = new PrismaClient();`
* In a serverless architecture, each file creating its own `new PrismaClient()` creates multiple connection pools on every cold start, causing connection exhaustion and connection timeouts.
* All controllers must use the singleton exported by `backend/src/config/db.js`.

### Root Cause 5: Unreachable Localhost Database URL
* `backend/.env` points to `postgresql://postgres:Pgsql@9090@localhost:5433/gs_vision_db`.
* Vercel runs in the cloud; `localhost:5433` does not exist in Vercel's network.
* If the production Vercel project does not have a valid, accessible cloud PostgreSQL connection string (e.g. Supabase, Neon, AWS RDS, Railway), `PrismaClient` initialization will fail immediately on connection attempt.

### Root Cause 6: Missing `vercel.json` Routing
* Neither `backend` nor `frontend` had a `vercel.json`.
* For `backend`: Vercel needs to know how incoming requests map to the Express serverless handler.
* For `frontend`: Client-side routing with React Router (e.g. `/warranty/:token`, `/admin/product-units`) returns 404 upon browser refresh unless all requests rewrite to `/index.html`.

### Root Cause 7: Hardcoded `localhost:5000` in Frontend
* `frontend/src/pages/PublicClaimTrackingPage.jsx` and `PublicWarrantyPage.jsx` both had:
  ```javascript
  const API_BASE = 'http://localhost:5000/api';
  ```
* When visited in production (`https://gs-computer-eosin.vercel.app`), the client attempts to reach `http://localhost:5000/api` on the visitor's machine, causing network failures.

### Root Cause 8: Read-Only Filesystem in Serverless
* `backend/src/middleware/uploadMiddleware.js` called `fs.mkdirSync(uploadDir, { recursive: true })` at module load time. On Vercel, filesystems outside `/tmp` are read-only (`EROFS`).

---

## 3. REQUIRED DEPLOYMENT ARCHITECTURE

```
[ Visitor / Client Browser ]
           │
           ▼
[ Frontend: Vercel (gs-computer) ]
  • React 19 + Vite SPA
  • vercel.json rewrite (all routes -> /index.html)
  • VITE_API_URL = "https://gs-computer-backend.vercel.app/api"
           │
           │ HTTPS API Calls (Bearer Token + JSON)
           ▼
[ Backend: Vercel Serverless (gs-computer-backend) ]
  • Node.js Serverless Function (api/index.js)
  • Express App (src/app.js) - NO app.listen in serverless
  • Dynamic CORS (supports production domain + preview *.vercel.app + localhost)
  • Prisma Client Singleton (src/config/db.js)
  • vercel-build: "prisma generate"
           │
           │ Connection Pooling (SSL enabled)
           ▼
[ Hosted PostgreSQL Database (Supabase / Neon / RDS / Railway) ]
  • DATABASE_URL = "postgresql://user:pass@host:5432/dbname?sslmode=require&pgbouncer=true"
  • DIRECT_URL   = "postgresql://user:pass@host:5432/dbname?sslmode=require"
```

---

## 4. ACTION PLAN

| Phase | Task | Status |
|---|---|---|
| **Phase 2** | Add `binaryTargets` to `schema.prisma` & `vercel-build` to `backend/package.json` | Ready |
| **Phase 3** | Split `server.js` into `app.js` + `server.js` + `api/index.js` for serverless | Ready |
| **Phase 4** | Refactor `db.js` into global singleton & point all controllers to it | Ready |
| **Phase 5** | Create complete `.env.example` files and deployment checklist | Ready |
| **Phase 6** | Remove hardcoded URLs in frontend; configure dynamic CORS | Ready |
| **Phase 7** | Add production-safe `/api/health` with non-crashing database diagnostic | Ready |
| **Verification**| Test local build, unit tests, and confirm Vercel readiness | Ready |
