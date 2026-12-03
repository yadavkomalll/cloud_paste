# Cloud Paste

**Share code. Share ideas. Instantly.**

Cloud Paste is a three-tier cloud-based code, terminal command, configuration, and study note sharing application inspired by Pastebin and GitHub Gists. Users can create shareable snippet links without registering, configure automatic expiration, optionally protect snippets with a password, and delete snippets securely using a one-time deletion token.

---

## Features

- **Instant Anonymous Sharing:** Create snippets without accounts via unguessable UUID v4 URLs (`/p/:id`).
- **CodeMirror 6 Editor & Prism.js Viewer:** Syntax highlighting for 14 formats (`text`, `javascript`, `python`, `java`, `c`, `cpp`, `html`, `css`, `json`, `yaml`, `bash`, `sql`, `dockerfile`, `hcl`).
- **Server-Enforced Expiration:** Supports `10min`, `1hour`, `24hours`, `7days`, and `never` (permanent). Expired snippets are blocked on every read (`410 Gone`) and purged periodically via `node-cron`.
- **Optional Password Lock:** Passwords are hashed with `bcrypt` and unlocked safely over `POST /api/snippets/:id/unlock` without exposing secrets in URLs.
- **Token-Authorized Deletion:** Every created paste returns a one-time 256-bit `deletionToken`; only its SHA-256 hash is stored in PostgreSQL and verified with `crypto.timingSafeEqual`.
- **SaaS-Grade UI:** Responsive dark and light themes, copy link/content actions with toast notifications, line wrapping, and dedicated Expired / Not Found screens.
- **Security Hardening:** Helmet headers, CORS origin restrictions, tiered `express-rate-limit` policies, Zod input validation, 512 KB payload caps, parameterized PostgreSQL queries, and XSS-safe React token rendering.

---

## Architecture Overview

```mermaid
flowchart LR
    U[Browser / React + Vite] -->|HTTPS REST JSON| API[Express 5 API + Zod + Helmet + Rate Limit]
    API -->|Parameterized SQL via pg.Pool| DB[(PostgreSQL / Supabase)]
    CRON[node-cron Cleanup Job] -->|DELETE expired rows| DB
```

See [docs/architecture.md](docs/architecture.md) for sequence diagrams and security details, and [docs/api.md](docs/api.md) for the full REST API reference.

---

## Technology Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router, Axios, CodeMirror 6 (`@uiw/react-codemirror`), Prism.js, Lucide Icons
- **Backend:** Node.js, Express 5, Zod, `bcrypt`, `helmet`, `cors`, `express-rate-limit`, `node-cron`, `dotenv`
- **Database:** PostgreSQL (`pg` connection pool, SQL migrations, check constraints, partial expiration index)
- **Testing:** Vitest, Supertest

---

## Project Structure

```text
cloud-paste/
├── frontend/
│   ├── src/
│   │   ├── components/    # Navbar, Footer, CodeEditor, CodeViewer, ToastContainer
│   │   ├── context/       # ThemeContext, ToastContext
│   │   ├── hooks/         # useCopyToClipboard, useTheme, useToast
│   │   ├── pages/         # LandingPage, CreateSnippetPage, ViewSnippetPage, ExpiredPage, NotFoundPage
│   │   ├── services/      # api.js (Axios client & error normalization)
│   │   ├── utils/         # constants.js, formatters.js, deletionTokens.js
│   │   └── App.jsx
│   ├── vite.config.js
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── config/        # env.js, db.js, migrate.js
│   │   ├── controllers/   # healthController.js, snippetController.js
│   │   ├── jobs/          # cleanupJob.js
│   │   ├── middleware/    # errorHandler.js, rateLimiter.js, validateRequest.js
│   │   ├── routes/        # healthRoutes.js, snippetRoutes.js
│   │   ├── services/      # snippetService.js, pgSnippetRepository.js, memorySnippetRepository.js
│   │   ├── utils/         # AppError.js, crypto.js, expiration.js
│   │   ├── validators/    # snippetValidator.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   ├── unit/          # cleanupJob.test.js, crypto.test.js, expiration.test.js
│   │   └── integration/   # snippetsApi.test.js
│   └── package.json
├── database/
│   ├── migrations/        # 001_create_snippets_table.sql
│   └── schema.sql
├── docs/
│   ├── architecture.md
│   └── api.md
├── .env.example
├── .gitignore
└── README.md
```

---

## Local Setup & Running

### 1. Configure Environment Variables
Copy `.env.example` to `backend/.env` and fill in your PostgreSQL connection details (`DATABASE_URL` for Supabase/Neon with `DB_SSL=true`, or local `DB_HOST`/`DB_NAME`/`DB_USER`/`DB_PASSWORD` with `DB_SSL=false`):

```env
NODE_ENV=development
PORT=5000
CORS_ORIGIN=http://localhost:5173
DATABASE_URL=postgresql://user:password@host/db?sslmode=require
DB_SSL=true
MAX_CONTENT_BYTES=524288
CLEANUP_CRON=*/5 * * * *
```

### 2. Install Dependencies & Run Database Migrations
In `backend/`:
```powershell
npm install
npm run migrate
```

In `frontend/`:
```powershell
npm install
```

### 3. Start Development Servers
Terminal 1 (`backend/`):
```powershell
npm run dev
```

Terminal 2 (`frontend/`):
```powershell
npm run dev
```

Open `http://localhost:5173/`. Vite proxies `/api/*` requests to `http://localhost:5000`.

---

## Verification Commands

- **Backend unit & integration tests** (`backend/`):
  ```powershell
  npm test
  ```
- **Frontend lint & production build** (`frontend/`):
  ```powershell
  npm run lint
  npm run build
  ```

---

## Deployment Readiness Notes

1. Set `NODE_ENV=production`, `CORS_ORIGIN` to your deployed frontend origin, and `DATABASE_URL` + `DB_SSL=true` on your backend host.
2. Run `npm run migrate` during deployment before starting `npm start`.
3. Build static frontend assets with `npm run build` in `frontend/` (outputs to `frontend/dist/`) and configure `VITE_API_BASE_URL` if the API is hosted on a separate origin.
