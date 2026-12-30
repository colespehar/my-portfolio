---
name: new-project
description: Scaffold a production-ready full-stack application with FastAPI, React, Supabase (Postgres + Auth), Docker, and staff-level architecture decisions baked in. Does NOT create GitHub Actions workflows by default — add CI only when the user explicitly asks for it, since Actions minutes are billed on private repos.
disable-model-invocation: false
argument-hint: <project-name>
---

# New Project Scaffold

Scaffold a new full-stack application called **$ARGUMENTS** (or prompt the user for a name if none given).

This skill builds a **web app**. If the user wants a native Mac app, use the `mac-app` skill instead. If it is unclear which they want, ask before scaffolding.

This skill creates a production-ready monorepo with every foundational decision already made — the same architecture patterns proven in the WalletTree codebase. The goal is to let the user hit the ground running on any new idea without re-inventing infrastructure.

### Environment model (important)

| Environment | Database | Auth |
|---|---|---|
| Local dev (`docker-compose up`) | **Local Postgres** (container, no external deps) | Bypass mode (mock user, no Supabase) |
| Deployed dev (Render) | **Supabase Postgres** | Supabase Auth |
| Prod (Render) | **Supabase Postgres** (separate project) | Supabase Auth |

The user should never need a Supabase account or network connection to start building. Supabase only enters the picture when they deploy. Both deployed envs use Supabase — dev and prod each point at their own Supabase project, with `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_JWKS_URL` (and matching JWT issuer) configured per-service in the Render dashboard.

## What to Generate

Create the full directory structure and all files listed below. Use the project name for:
- Database name
- Docker service names
- API title/description
- Page titles
- render.yaml service names

Replace `wallettree` references with the project name. Use `$ARGUMENTS` as the project name slug (lowercase, hyphens to underscores for Python).

---

## Directory Structure

```
<project-name>/
├── CLAUDE.md                    # AI context file (see template below)
├── PLAN.md                      # Empty execution plan
├── SPEC.md                      # Empty spec placeholder
├── docker-compose.yml
├── render.yaml                  # Production deploy config (Render)
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── pytest.ini
│   ├── alembic.ini
│   ├── .env.example
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/
│   │       └── 001_initial_schema.py
│   ├── tests/
│   │   ├── conftest.py
│   │   └── test_health.py
│   └── app/
│       ├── main.py
│       ├── config.py
│       ├── database.py
│       ├── auth.py              # Supabase ES256 JWT verification (works without Supabase configured)
│       ├── logging_config.py
│       ├── limiter.py
│       ├── models.py
│       ├── schemas.py
│       └── routers/
│           ├── __init__.py
│           ├── auth.py
│           └── users.py
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   ├── index.html
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── api.ts
│       ├── types.ts
│       ├── constants.ts
│       ├── themes.ts
│       ├── index.css
│       ├── vite-env.d.ts
│       ├── context/
│       │   ├── AuthContext.tsx
│       │   ├── ThemeContext.tsx
│       │   └── ToastContext.tsx
│       ├── components/
│       │   ├── ErrorBoundary.tsx
│       │   └── Loader.tsx
│       └── pages/
│           ├── Landing.tsx
│           ├── Login.tsx
│           ├── NotFound.tsx
│           └── ErrorPage.tsx
└── specs/                       # Feature-specific planning docs
```

---

## Architecture Decisions (Baked In)

### Backend (FastAPI + Python 3.11+)
- **Framework**: FastAPI with uvicorn, lifespan context manager
- **ORM**: SQLAlchemy 2.0 with `Mapped` column syntax, `DeclarativeBase`
- **Migrations**: Alembic, auto-run on startup via `alembic upgrade head` in lifespan
- **Config**: `pydantic-settings` with `.env` file loading and typed defaults
- **Required deps gotcha**: `requirements.txt` MUST include `email-validator` whenever any Pydantic schema uses `EmailStr` (the user model in this scaffold does). Pydantic 2.x does not bundle the validator, and the import error only surfaces at app startup. Either include `email-validator==2.2.0` directly or add `pydantic[email]` to the pin.
- **Auth**: Supabase ES256 JWT verification via JWKS with 1-hour TTL cache, `kid`-miss forces refresh. Pin both `audience="authenticated"` and `issuer=f"{SUPABASE_URL}/auth/v1"` in `jwt.decode` to prevent sibling-project token replay. **CRITICAL: app must work without Supabase** — if `SUPABASE_URL` is empty or unset, auth endpoints return mock/bypass behavior so the app runs locally without any Supabase setup. Include `get_current_user` (required, 401), `get_optional_user` (returns None), and `get_admin_user` (wraps current, 403) dependencies.
- **Logging**: Structured JSON logs with per-request correlation IDs (`x-request-id` header). ContextVar-based request ID propagation.
- **Security**: CORS restricted to `FRONTEND_URL`, security headers middleware (CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy)
- **Rate limiting**: slowapi with in-memory storage, 100/minute default
- **Health check**: `/api/health` endpoint checking DB connectivity and Supabase reachability. Split a separate `/api/liveness` that returns 200 without touching DB/Supabase — point Render's health check at liveness so DB blips don't restart the service.
- **Models**: UUID primary keys, timezone-aware timestamps, `utcnow()` helper
- **Service layer**: Keep router handlers thin — business logic goes in `app/services/` (create this directory but leave empty, with a note in CLAUDE.md)
- **Transaction safety**: All `db.commit()` calls wrapped in try/except with `db.rollback()` on failure
- **Testing**: pytest with in-memory SQLite, `StaticPool`, dependency overrides for auth bypass, auto-create/drop tables per test

### Frontend (React 18 + Vite + TypeScript)
- **Build**: Vite 5 with React plugin + Tailwind CSS v4 via `@tailwindcss/vite`
- **Routing**: React Router DOM v6 with lazy-loaded routes via `React.lazy` + `Suspense`
- **Auth**: `@supabase/supabase-js` client wrapped in custom `AuthContext` that syncs with backend. Supabase session token becomes the `Authorization: Bearer` header in `api.ts`. **Must work without Supabase** — if `VITE_SUPABASE_URL` is empty, AuthContext provides a mock user or null without crashing.
- **State**: React Context for auth, theme, toasts. No Redux/Zustand — contexts are sufficient for most apps.
- **API layer**: Type-safe fetch wrapper in `api.ts` with injectable token getter, automatic Bearer header, structured error handling
- **Themes**: Multi-theme support with `ThemeContext` + `themes.ts` definitions. At least 3 themes (dark, light, one fun one). Session storage caching to prevent flash.
- **Smooth theme transitions**: CSS `.theme-transitioning` class toggled during theme switch for 300ms color crossfade
- **Error handling**: `ErrorBoundary` class component wrapping routes, themed `ErrorPage` for HTTP errors (429, 500, 503)
- **Toast notifications**: `ToastContext` with slide-in/slide-out animations, auto-dismiss after 4s
- **CSS architecture**:
  - Tailwind v4 with `@import "tailwindcss"` in index.css
  - Custom `@keyframes` for fade-in, scale-pop, shimmer, shake, slide-in/out
  - Component utility classes (`.animate-fade-in`, `.shimmer`, etc.)
  - Brand color constants in `constants.ts` (BRAND palette + Z-index scale)
  - Theme-aware pages use `theme.*` from context; non-themed pages use `BRAND.*` from constants
- **Testing**: Vitest with jsdom, React Testing Library, `@testing-library/jest-dom` matchers
- **Provider stack** (outermost to innermost): `StrictMode` > `BrowserRouter` > `AuthProvider` > `ThemeProvider` > `ToastProvider` > `App` (Supabase is a client instance instantiated once in `lib/supabase.ts` — no Provider wrapper needed; `AuthProvider` owns `supabase.auth.onAuthStateChange` subscription)

### Docker (local dev only)
- `docker-compose.yml` is the single source of truth for the local environment. Three services: `db` (`postgres:15-alpine`, this is the local database — **never talks to Supabase**), `backend`, `frontend`.
- Backend reads `DATABASE_URL=postgresql://postgres:postgres@db:5432/<project_slug>` from compose — no env file needed to get started.
- Hot-reload via volume mounts (`./backend/app:/app/app`, `./frontend/src:/app/src`)
- Backend Dockerfile: `python:3.11-slim`, install requirements, run uvicorn
- Frontend Dockerfile: `node:20-alpine`, install deps, run vite dev server
- Persistent `pgdata` volume so data survives `docker-compose down` (use `down -v` to wipe)

### CI
- **No GitHub Actions workflows ship by default.** Actions minutes are billed on private repos and most new projects don't warrant them yet. Document how to run tests locally via `docker compose run` in CLAUDE.md instead.
- Add `.github/workflows/` only if the user explicitly asks for CI, or when the project is going public and needs PR gating.

### Deployment (Render + Supabase)
- `render.yaml` defines the Python backend service and the static frontend. **No managed Postgres block** — the database is Supabase, not Render's pg.
- API proxy rewrite rules (`/api/*` → backend)
- SPA fallback routing (`/*` → `/index.html`)
- `sync: false` for every secret that differs per env (`DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_JWKS_URL`, `SUPABASE_JWT_ISSUER`, `SUPABASE_SERVICE_ROLE_KEY` if needed). Set them per-service in the Render dashboard — dev backend points at dev Supabase, prod backend points at prod Supabase.
- `DATABASE_URL` in production uses the Supabase **session pooler** (port 5432) for long-lived app connections — never the transaction pooler for apps that rely on prepared statements / `SET LOCAL`.
- The Docker `db` service is a local-dev thing; it does not ship to Render.

### Project Management Conventions
- **PLAN.md**: Track features as `- [ ]` / `- [x]` checkboxes with PR numbers. Sections: Planned (Features), Planned (Monetization), Planned (Refactor), Paused, Completed.
- **CLAUDE.md**: Complete AI context file with project structure, architecture decisions, commands, and conventions. Updated as the project evolves.
- **PR workflow**: One feature per PR, descriptive commit messages
- **Branch naming**: `feature/description`, `fix/description`, `refactor/description`

---

## Local-first, Supabase-on-deploy (Critical)

The scaffold MUST run end-to-end without any external service. Local dev is self-contained; Supabase enters the picture only at deploy time.

### Local dev
- **Database**: the `db` service in `docker-compose.yml` (`postgres:15-alpine`). This is the authoritative local database. `DATABASE_URL` is set in compose; the backend reads it directly.
- **Auth**: bypass mode. The backend and frontend both detect the unset Supabase env and return a mock user so the app is usable immediately.

**Backend `auth.py`**:
```python
# If SUPABASE_URL is empty, skip JWT verification entirely
if not settings.SUPABASE_URL:
    # Return a mock user or create one on the fly
    # This lets the app run locally without any Supabase setup
```

**Frontend `AuthContext.tsx`**:
```typescript
// If VITE_SUPABASE_URL is not set, provide a dev-mode context
// that returns a mock user without requiring Supabase login
const isAuthEnabled = !!import.meta.env.VITE_SUPABASE_URL;
```

### Deployed (Render dev + prod)
- **Database**: Supabase Postgres. Override `DATABASE_URL` per-service in the Render dashboard so dev points at the dev Supabase project and prod points at the prod Supabase project.
- **Auth**: Supabase Auth. Set `SUPABASE_URL`, `SUPABASE_JWKS_URL`, and `SUPABASE_JWT_ISSUER` per-service. The backend's bypass branch goes cold automatically once `SUPABASE_URL` is populated.
- **Migrations**: Alembic `alembic upgrade head` runs on backend startup against whichever `DATABASE_URL` is set — so the same migration pipeline works for local Postgres, dev Supabase, and prod Supabase.

The user should be able to `docker-compose up` and immediately start building features against the local Postgres container. Supabase is wired up only when they're ready to deploy.

### Note on RLS (Supabase only)
The Postgres owner role used by the backend bypasses RLS by default. This is intentional — the backend is the only writer and enforces authorization in Python. But the `anon` and `authenticated` roles (used by any direct-from-client Supabase calls) MUST have RLS enabled with a deny-all default on every table. Never leave a table with RLS off once Supabase is wired up. See the security-baseline skill. Local Postgres has no RLS concern because there are no anon/authenticated roles and no direct client access.

---

## CLAUDE.md Template

Generate a CLAUDE.md that follows this structure:
```markdown
# <Project Name>

<One-line description>

## Dev Setup
docker-compose up / local setup instructions

## Project Structure
Full tree with descriptions

## Key Architecture Decisions
All the decisions listed above, summarized

## Commands
Frontend dev, backend dev, test commands (all via docker compose)

## Conventions
- Service layer for business logic
- Transaction safety
- Structured logging
- Theme context for styled pages
- BRAND constants for non-themed pages
- Z-index scale from constants
```

---

## After Scaffolding

Once all files are generated:
1. Initialize a git repository (`git init`)
2. Create an initial commit with all scaffold files
3. Tell the user:
   - Run `docker-compose up` to start
   - Frontend: http://localhost:5173
   - Backend: http://localhost:8000
   - Swagger docs: http://localhost:8000/docs
   - Supabase is optional — app works without it
   - Start building features by editing PLAN.md and creating PRs
4. Ask what the app is about so you can update SPEC.md and PLAN.md with the first features
