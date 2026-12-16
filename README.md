
﻿# International Buyer Finder

A full-stack web app for exporters to discover, manage, and export international buyer leads.

Built with **React + Vite + Tailwind CSS** (frontend), **Node.js + Express** (backend), and **MongoDB/Mongoose** (database).

## Features

- **Public dashboard**: `/` and `/dashboard` open without login using demo statistics. Restricted actions redirect to `/login` and return the user to the requested page after sign-in.
- **Authentication**: Register/login with JWT, protected private routes, logout. Buyer records are scoped per user.
- **Dashboard**: Total buyers, countries covered, recent records, pipeline/status overview.
- **Find Buyers (API-based discovery)**: Search/filter potential buyers by product/industry, country, company, and location. Supports pagination, loading/empty/error states, and saving a discovered buyer to your pipeline.
- **Buyer Management (manual CRM records)**: Add, view, edit, delete buyer records stored in MongoDB.
- **Manual Buyer Entry**: Company name, contact, country, city, website, industry, email, phone, status, source, notes.
- **Export module**:
  - Export **searched/discovered (API) buyers** from Find Buyers (selected or all filtered, CSV/Excel).
  - Export **manual/saved buyers** from Export Data (selected or all filtered, CSV/Excel).
- **Security/production hardening**: Helmet, rate limiting, Mongo sanitization, CORS allowlist, input validation, JWT-protected API routes, env-based secrets.

## Project structure

```text
API EXPORT/
├── client/                 # React frontend (Vite)
│   ├── public/_redirects   # Netlify SPA redirect
│   ├── vercel.json         # Vercel SPA rewrite
│   ├── .env                # Frontend env (local)
│   ├── .env.example
│   └── src/
│       ├── components/     # UI components (Sidebar, Topbar, BuyerForm, ProtectedRoute)
│       ├── context/        # AuthContext
│       ├── pages/          # Dashboard, FindBuyers, BuyersList, BuyerDetails, Add/Edit, ExportData, Login/Register
│       ├── services/api.js # Axios instance + API helpers (adds JWT)
│       └── utils/exportUtils.js
├── server/                 # Express backend
│   ├── .env                # Backend env (local) - DO NOT COMMIT
│   ├── .env.example
│   └── src/
│       ├── config/db.js
│       ├── controllers/    # auth + buyers + discovery controllers
│       ├── middleware/     # JWT auth, ObjectId validation
│       ├── models/         # User, Buyer (Mongoose)
│       ├── routes/         # /api/auth, /api/buyers, /api/discover-buyers
│       └── services/       # buyer search providers (sample/apollo/opencorporates)
└── README.md
```

## Prerequisites

- Node.js 18+ (Node 20 recommended)
- npm
- MongoDB (local) or MongoDB Atlas (cloud)

## 1) Local setup (beginner-friendly)

### A. Clone/copy the project
Place the project folder on your machine (you already have it).

### B. Configure backend environment
1. Open `server/.env`.
2. Make sure these are set:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/buyer_finder
CLIENT_URL=http://localhost:5173

JWT_SECRET=change_this_to_a_long_random_secret_before_production
JWT_EXPIRES_IN=7d
ALLOW_REGISTRATION=true

RATE_LIMIT_MAX=300
AUTH_RATE_LIMIT_MAX=20

BUYER_DATA_PROVIDER=sample
APOLLO_API_KEY=
OPENCORPORATES_API_TOKEN=
```

> Important: `JWT_SECRET` must be long/random in production. Never commit real secrets.

### C. Configure frontend environment
`client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

### D. Install dependencies
Open two terminals.

**Terminal 1 (backend)**
```bash
cd server
npm install
```

**Terminal 2 (frontend)**
```bash
cd client
npm install
```

### E. Run the app
Start backend (Terminal 1):
```bash
npm run dev
```

Start frontend (Terminal 2):
```bash
npm run dev
```

Open the frontend URL shown by Vite (usually `http://localhost:5173`).

## 2) First-time login (auth)

- The dashboard is public; click **Sign in** or any restricted action to open the login page.
- The backend allows **first account creation** automatically when there are no users yet (bootstrap).
- With `ALLOW_REGISTRATION=true` (default in this version), the **Sign Up** link creates accounts for additional users.
- Set `ALLOW_REGISTRATION=false` if you want administrator-only accounts after bootstrap.

## 3) Environment variables (reference)

### Server (`server/.env`)
| Variable | Description |
|---|---|
| `PORT` | Backend port (default 5000) |
| `NODE_ENV` | `development` or `production` |
| `MONGO_URI` | MongoDB connection string |
| `CLIENT_URL` | Allowed frontend origin(s). Comma-separated for multiple |
| `JWT_SECRET` | Secret used to sign JWTs (required) |
| `JWT_EXPIRES_IN` | Token expiry (e.g. `7d`) |
| `ALLOW_REGISTRATION` | `true`/`false` open registration after setup (`true` enables the public Sign Up flow) |
| `RATE_LIMIT_MAX` | General API rate limit per 15 min/IP |
| `AUTH_RATE_LIMIT_MAX` | Auth rate limit per 15 min/IP |
| `BUYER_DATA_PROVIDER` | `sample`, `apollo`, or `opencorporates` |
| `APOLLO_API_KEY` | Server-only Apollo API key |
| `OPENCORPORATES_API_TOKEN` | Server-only OpenCorporates token |

### Client (`client/.env`)
| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL (e.g. `https://your-api.onrender.com/api`) |

## 4) API endpoints (summary)

### Auth
- `GET /api/auth/setup-status` (public)
- `POST /api/auth/register` (public for first setup; then blocked unless enabled)
- `POST /api/auth/login` (public)
- `GET /api/auth/me` (private)

### Public demo
- `GET /api/public/dashboard-stats` (sample figures only; never reads private records)

### Buyers (private, JWT required, scoped to the signed-in user)
- `GET /api/buyers` (supports `search`, `country`, `status`)
- `GET /api/buyers/:id`
- `POST /api/buyers`
- `PUT /api/buyers/:id`
- `DELETE /api/buyers/:id`
- `GET /api/buyers/stats/summary`

### Buyer discovery (public sample search, JWT required only when saving)
- `GET /api/discover-buyers` (supports `q,country,company,location,industry,page,pageSize`)
- `GET /api/discover-buyers/filters`
- `GET /api/discover-buyers/status`
- Saving a discovery uses `POST /api/buyers`, which requires JWT.

## 5) External buyer-data provider (optional)

The Find Buyers module supports real providers via server-side env vars:

- **sample** (default): no key needed, demo data.
- **apollo**: set `BUYER_DATA_PROVIDER=apollo` and `APOLLO_API_KEY=...`
- **opencorporates**: set `BUYER_DATA_PROVIDER=opencorporates` and `OPENCORPORATES_API_TOKEN=...`

API keys are read **only on the server** and are never exposed to the frontend.

## 6) Production checklist (what was hardened)

- JWT authentication + protected frontend routes and protected API routes.
- Password hashing (`bcryptjs`) and JWT expiry.
- Input validation/sanitization in buyer APIs (whitelisted fields, email/website/status checks, regex escaping).
- Mongo ObjectId validation for ID routes.
- Security middleware: `helmet`, `express-mongo-sanitize`, JSON body size limit.
- Rate limiting (general + stricter auth limiter).
- CORS allowlist via `CLIENT_URL`.
- Central error handling and safer production error messages.
- Secrets kept in environment variables (`server/.env`, never frontend).

## 7) Pre-deploy smoke test checklist

Run locally before deploying:

- [ ] Backend starts with no errors (`npm run dev` in `server`)
- [ ] Frontend starts and loads (`npm run dev` in `client`)
- [ ] `/` and `/dashboard` show the demo dashboard in a fresh browser
- [ ] Add Buyer / Export / Buyer Management redirect visitors to `/login`
- [ ] Register new account works (`ALLOW_REGISTRATION=true`)
- [ ] Login/logout works
- [ ] After login the original restricted page/action resumes
- [ ] Create buyer (manual) works; required/email validation shows errors
- [ ] View/edit/delete buyer works
- [ ] Find Buyers search works (sample provider) and save-to-pipeline works
- [ ] Export Data exports selected/all filtered CSV and Excel
- [ ] Find Buyers export (selected/all filtered) works
- [ ] `GET /api/health` returns ok

## 8) Deployment (beginner step-by-step)

See the detailed deployment guide in the chat response / project notes. Recommended simple stack:
- **MongoDB Atlas** (database)
- **Render** (backend web service)
- **Vercel** or **Netlify** (frontend)

## Troubleshooting

- **CORS error in browser**: `CLIENT_URL` on backend must exactly match your frontend URL (including https, no trailing slash mismatch).
- **401 Unauthorized**: token missing/expired. Log in again.
- **MongoDB connection error**: check `MONGO_URI`, Atlas IP allowlist, and DB user/password.
- **Frontend can't reach API**: verify `VITE_API_URL` points to deployed backend `/api`.
- **Render cold start**: free tier may sleep; first request can be slow.

## License
ISC (you can change this).
