# NammaOorFix

**NammaOorFix** is a full-stack civic issue reporting and municipal resolution portal built with **React, TypeScript, Vite, Tailwind CSS, Node.js, Express, MongoDB, JWT authentication, Leaflet maps, and K-Means hotspot clustering**.

- **Live Application:** https://nammaoorfix.vercel.app
- **Repository:** https://github.com/Yamuna-b/NammaOorFix

---

## Core Capabilities

### Citizen Flow
- **Issue Creation & Media Upload:** Report civic grievances with title, category, priority (`Low`, `Medium`, `High`, `Urgent`), ward selection, image attachments (`multipart/form-data`), and interactive Leaflet map location pinning (click-to-pin, address search, or browser geolocation).
- **Status Tracking:** Monitor live status progression (`Reported` → `Acknowledged` → `In Progress` → `Resolved`) and official department replies in **My Issues** and **Issue Details**.
- **Community Engagement:** Browse & filter the **Public Feed** by status, category, ward, and sort order (`Most Recent`, `Most Popular`, `Most Urgent`), upvote/downvote issues, and post comments.

### Officer & Admin Dashboard (Role-Based Access)
- **Role-Aware Navigation & Route Guards:** Enforced client-side (`ProtectedRoute`) and server-side (`protect`, `requireOfficerOrAdmin`, `requireAdmin`) for `user` (Citizen), `official` (Department Officer), and `admin` (System Admin).
- **Department, Status & Urgency Filters:** Filter complaints by assigned department (`EB`, `Madurai Corp`, `PWD`, `Water Supply`, `Health`, `Urban Planning`, `Education`, `Transport`), status, priority/severity, or search query.
- **Geospatial Hotspot Clustering (`ml-kmeans`):** Interactive Leaflet map displaying K-Means hotspot clusters sized by complaint density and colored by dominant severity, with toggleable individual issue pins.
- **Admin User Management:** Verify officer accounts and assign municipal departments from the Admin Dashboard.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7, Axios, Leaflet / React Leaflet
- **Backend:** Node.js, Express 5, MongoDB & Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `multer` (memory storage), `ml-kmeans`
- **Testing:** Playwright (`@playwright/test`) E2E tests
- **Deployment:** Vercel (Static Edge CDN + Serverless Express API via `vercel.json` and `api/index.js`)

---

## Project Structure

```text
NammaOorFix/
├── api/
│   └── index.js                # Vercel serverless Express entrypoint
├── client/
│   ├── src/
│   │   ├── Components/         # Navbar, HotspotMap, IssueCard, ProtectedRoute, etc.
│   │   ├── Pages/              # Login, Register, ReportIssue, MyIssues, OfficerDashboard, AdminDashboard, etc.
│   │   ├── context/            # AuthContext & role routing helpers
│   │   ├── services/           # Axios client & base URL rewrite
│   │   ├── types/              # Shared TypeScript interfaces
│   │   └── utils/              # Leaflet setup & issue formatting helpers
│   ├── tsconfig.json
│   └── vite.config.ts
├── server/
│   ├── models/                 # Mongoose schemas (User, Issue, Ward)
│   ├── seed_comprehensive.js   # Seeds Madurai wards, demo accounts, and realistic issues
│   └── server.js               # Express API & production static server
├── Datasets/
│   └── madurai_comprehensive_location_lookup_SAFE.csv
├── tests/e2e/
│   └── nammaoorfix.spec.ts     # Playwright E2E tests
├── playwright.config.ts
├── vercel.json
└── package.json
```

---

## Environment Variables

Copy the example files before running locally:
- `server/.env.example` → `server/.env`
- `client/.env.example` → `client/.env` (optional)

| Variable | Scope | Description |
| --- | --- | --- |
| `MONGODB_URI` | Server | MongoDB Atlas SRV URI or local `mongodb://localhost:27017/nammaoorfix` |
| `JWT_SECRET` | Server | Secret key for signing JWT tokens (generate via `node server/secret_key.js`) |
| `JWT_EXPIRES_IN` | Server | Token expiration window (default: `90d`) |
| `PORT` | Server | Express server port for local development (default: `5000`) |
| `NODE_ENV` | Server | `development` or `production` |
| `VITE_API_URL` | Client (optional) | Overrides backend origin in custom split deployments |

### MongoDB Connection Setup
1. Create a free cluster on **MongoDB Atlas** (or run local MongoDB on port `27017`).
2. In Atlas **Network Access**, allow your IP (or `0.0.0.0/0` for Vercel serverless functions).
3. Copy the SRV connection string into `MONGODB_URI` in `server/.env` (and in Vercel Project Environment Variables for production).

---

## Local Setup & Commands

1. **Install dependencies**
   ```bash
   npm install
   npm install --prefix server
   npm install --prefix client
   ```

2. **Seed local demo data** (requires the three `DEMO_*_PASSWORD` values in `server/.env`)
   ```bash
   node server/seed_comprehensive.js --confirm-destructive
   ```
   This deletes all Ward, Issue, and User records in the configured database before seeding. Use only with disposable development data; the script refuses to run when `NODE_ENV=production`.

3. **Run backend and frontend locally**
   ```bash
   # Terminal 1 (API on http://localhost:5000)
   node server/server.js

   # Terminal 2 (Client on http://localhost:5173)
   npm run dev --prefix client
   ```

4. **TypeScript check, production build & Playwright E2E tests**
   ```bash
   npm run typecheck --prefix client
   npm run build --prefix client
   npm run test:e2e
   ```

---

## API Endpoints

### Health & Metadata
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check |
| `GET` | `/wards` | Public | List Madurai wards & zones |

### Authentication & Profile
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | Register citizen account & return JWT |
| `POST` | `/auth/login` | Public | Authenticate user & return JWT |
| `GET` | `/auth/logout` | Public | Logout confirmation |
| `GET` | `/user/me` | Authenticated | Get profile & user's reported issues |
| `PUT` | `/user/update` | Authenticated | Update profile name, username, bio, avatar |

### Citizen Issues, Voting & Comments
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/complaints` | Authenticated | Create issue with multipart image upload & map coordinates |
| `GET` | `/api/complaints` | Public | List/filter issues (`status`, `category`, `department`, `priority`, `wardNumber`, `search`, `sort`, `page`, `limit`) |
| `GET` | `/api/complaints/my` | Authenticated | List current citizen's issues |
| `GET` | `/api/complaints/:id` | Public | Get full issue details, timeline, comments & replies |
| `POST` | `/api/complaints/:id/comments` | Authenticated | Add comment to an issue |
| `POST` | `/issues/:id/upvote` | Authenticated | Toggle upvote |
| `POST` | `/issues/:id/downvote` | Authenticated | Toggle downvote |
| `GET` | `/issues/clustered` | Public | K-Means (`ml-kmeans`) hotspot clusters with optional filters |

### Officer & Admin Operations
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `PATCH` | `/api/complaints/:id/status` | Officer / Admin | Update status, assign department, add official reply |
| `POST` | `/issues/:id/acknowledge` | Officer / Admin | Acknowledge issue |
| `POST` | `/issues/:id/resolve` | Officer / Admin | Mark issue resolved |
| `POST` | `/issues/:id/reply` | Officer / Admin | Add official reply |
| `GET` | `/admin/users` | Admin | List registered users & officers |
| `POST` | `/admin/users/:id/verify` | Admin | Verify officer & assign department |
| `POST` | `/admin/users/:id/role` | Admin | Update user role/department/verification |

---

## Deployment (Vercel All-in-One)

1. Push the repository to GitHub (`Yamuna-b/NammaOorFix`).
2. Import the project in **Vercel** (`vercel.json` builds `client/dist` via `npm run build` and routes API requests to `api/index.js`).
3. Set `MONGODB_URI`, `JWT_SECRET`, and `NODE_ENV=production` in **Vercel Project Settings → Environment Variables**.
4. In MongoDB Atlas → Network Access, allow connections from the Vercel deployment. Vercel serverless functions do not have a fixed outbound IP by default; use an appropriate static egress setup or a broad allowlist for a throwaway demo cluster. Keep production data on a restricted network.
5. Deploy to production (`https://nammaoorfix.vercel.app`). Demo users are not created in production automatically; create and verify production accounts through a secure admin process.

*(Alternative single-server Node deployment configs `railpack.json` and `start.sh` are also included for Railway/Render.)*
---
