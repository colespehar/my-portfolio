---
name: deploy-infra
description: Apply proven infra defaults for web apps — Docker-compose-only commands (no local toolchains), multi-stage Dockerfiles, Alembic auto-run on startup, Supabase Postgres with pg_cron retention jobs, Render deploy with explicit SPA rewrites + catch-all OG proxy, env vars via Render env groups, BYTEA avatars (no S3), GitHub Actions via `docker compose run`. Use when setting up deployment, CI, or data layer for a new web app.
disable-model-invocation: true
---

# Deploy & Infrastructure Patterns

Deployment, containers, DB, and CI decisions from a shipped FastAPI + React + Supabase + Render stack. Most decisions generalize to any platform; the `render.yaml` specifics translate to Railway/Fly/Netlify with small changes.

## Philosophy

- **Docker-only commands.** No local Python or Node required. `docker compose run --rm` for every test, build, migration. Reproducible across laptops and CI.
- **Auto-migrate on startup.** The app converges to `head` every time it boots. No out-of-band `alembic upgrade` step to forget.
- **Managed services for stateful.** Supabase for Postgres + Auth. Resend for email. Don't run your own.
- **Env vars in the platform vault.** Never in git, never in `render.yaml`, never in Docker images.
- **Explicit SPA routes in the CDN.** Unknown paths catch-all to the OG proxy; known paths serve the SPA shell directly. Hand-edit this list as you add routes.
- **Retention is provisioned, not retrofitted.** Tables with unbounded growth (error logs, analytics events) get a `pg_cron` purge job at creation time.

## Commands

Everything via `docker compose`:

```bash
# Dev
docker-compose up                   # Full stack
docker-compose up -d                # Detached
docker-compose down -v              # Teardown with volumes

# Tests
docker compose run --rm --no-deps -e DATABASE_URL=sqlite:// backend python -m pytest tests/ -v
docker compose run --rm --no-deps frontend npm test

# Build
docker compose run --rm --no-deps frontend npm run build
```

- `--rm` — remove container after. Prevents stale containers piling up.
- `--no-deps` — don't start `depends_on` services (faster when you only need one).
- `-e DATABASE_URL=sqlite://` — in-memory SQLite for tests (bypasses real DB).

Document these in `CLAUDE.md` so new contributors don't invent their own command flavors.

## Docker Compose (dev)

Two services: `backend` (Python) and `frontend` (Node).

```yaml
services:
  backend:
    build:
      context: ./backend
      args:
        DEV: "true"
    environment:
      DATABASE_URL: ${DATABASE_URL}
      SUPABASE_URL: ${SUPABASE_URL}
      SUPABASE_SERVICE_ROLE_KEY: ${SUPABASE_SERVICE_ROLE_KEY}
      FRONTEND_URL: http://localhost:5173
      ENVIRONMENT: development
    volumes:
      - ./backend/app:/app/app      # hot reload
    ports:
      - "8000:8000"
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

  frontend:
    build:
      context: ./frontend
      target: build                  # dev target
    environment:
      VITE_SUPABASE_URL: ${SUPABASE_URL}
      VITE_SUPABASE_ANON_KEY: ${SUPABASE_ANON_KEY}
      VITE_API_URL: ""               # proxy via Vite
    volumes:
      - ./frontend/src:/app/src      # hot reload
    ports:
      - "5173:5173"
    depends_on:
      - backend
    command: npm run dev -- --host 0.0.0.0
```

**Volumes for hot reload** — `./backend/app:/app/app` and `./frontend/src:/app/src`. Only mount source dirs, not the whole project (so `node_modules` / `__pycache__` stay in the image).

## Dockerfiles

**Backend** (single-stage; ARG toggles dev requirements; **runs as non-root**):

```dockerfile
FROM python:3.11-slim
ARG DEV=false
RUN groupadd -g 1001 app && useradd -u 1001 -g app -s /usr/sbin/nologin -M app
WORKDIR /app
COPY --chown=app:app requirements.txt requirements-dev.txt ./
RUN if [ "$DEV" = "true" ]; then pip install -r requirements-dev.txt; else pip install -r requirements.txt; fi
COPY --chown=app:app app ./app
COPY --chown=app:app alembic ./alembic
COPY --chown=app:app alembic.ini ./
USER app
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "4"]
```

Dev overrides CMD to add `--reload` in compose. Prod uses `--workers 4`. Verify the non-root switch with `docker compose run --entrypoint "" backend id` → expect `uid=1001(app)`. The whole test suite running under uid 1001 self-validates.

**Frontend** (multi-stage: build in Node, serve from nginx):

```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . ./
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

`nginx.conf` serves `dist/` and falls back to `index.html` for SPA routing (locally; Render handles this via `render.yaml` in prod).

## Database (Supabase Postgres + Alembic)

- **Supabase** for Postgres + Auth. Free tier is enough for early stages; PITR and daily backups included.
- **Separate projects for dev and prod.** Same schema (migrations), different data, different service-role keys.
- **No local Postgres.** Dev connects to a dev Supabase project; CI uses in-memory SQLite; prod connects to prod Supabase.

**Alembic migrations:**

```
backend/alembic/
├── alembic.ini
├── env.py
└── versions/
    ├── 001_initial_schema.py
    ├── 002_add_is_admin.py
    └── ...            # sequentially numbered
```

**Auto-run on startup** (FastAPI lifespan):

```python
def _run_migrations():
    # If tables exist but alembic_version doesn't, stamp at first migration
    if _tables_exist(engine) and not _alembic_version_exists(engine):
        command.stamp(alembic_cfg, "001")
    command.upgrade(alembic_cfg, "head")
```

Container restarts always converge to `head`. Stamp-if-pre-existing handles migrating legacy DBs without manual intervention. Tests stub this out via a fixture that creates all tables directly.

## pg_cron retention jobs

Tables with unbounded growth get a nightly purge — provisioned at DB creation, documented in `CLAUDE.md` for reprovisioning.

```sql
CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.schedule(
  'purge-request-errors',
  '0 3 * * *',
  $$DELETE FROM request_errors WHERE created_at < now() - interval '10 days'$$
);

-- add more jobs for analytics_events, platform_events, etc. as they accumulate
```

**Dual enforcement:** pair the cron job with an in-app purge on every relevant admin fetch (`admin_service.purge_old_request_errors(db)` called before returning the list). Two independent purges means the table never grows past retention even if one enforcement fails.

## Deployment (Render)

Two services: static frontend + API backend. Single `render.yaml` in the repo root.

```yaml
services:
  - type: web
    name: project-api
    runtime: python
    plan: free
    rootDir: backend
    buildCommand: pip install -r requirements.txt
    startCommand: uvicorn app.main:app --host 0.0.0.0 --port $PORT
    healthCheckPath: /api/health
    envVars:
      - key: PYTHON_VERSION
        value: "3.11.0"
      - key: PYTHONUNBUFFERED
        value: "1"
      - key: DATABASE_URL
        sync: false                  # pull from dashboard, not yaml
      - key: SUPABASE_URL
        sync: false
      - key: SUPABASE_SERVICE_ROLE_KEY
        sync: false
      - key: FRONTEND_URL
        value: https://www.yourdomain.com

  - type: static
    name: project-frontend
    rootDir: frontend
    buildCommand: npm install && npm run build
    staticPublishPath: dist
    headers:
      - path: /assets/*
        name: Cache-Control
        value: public, max-age=31536000, immutable
      - path: /*
        name: Cache-Control
        value: no-cache
      - path: /*
        name: X-Frame-Options
        value: DENY
      - path: /*
        name: Content-Security-Policy
        value: "default-src 'self'; ..."
    routes:
      # API passthrough
      - type: rewrite
        source: /api/*
        destination: https://project-api.onrender.com/api/*
      # OG passthrough
      - type: rewrite
        source: /og/*
        destination: https://project-api.onrender.com/og/*
      # Known SPA routes → serve SPA shell directly (must come before the catch-all)
      - type: rewrite
        source: /
        destination: /index.html
      - type: rewrite
        source: /login
        destination: /index.html
      - type: rewrite
        source: /signup
        destination: /index.html
      - type: rewrite
        source: /settings
        destination: /index.html
      - type: rewrite
        source: /analytics
        destination: /index.html
      # ... one per known app route ...
      - type: rewrite
        source: /embed/*
        destination: /index.html
      # Catch-all: unknown paths (likely /{username}) go to backend OG proxy
      - type: rewrite
        source: /*
        destination: https://project-api.onrender.com/render/*
```

**Why explicit SPA routes:** without them, every SPA-route request would hit the catch-all `/render/*` proxy → backend fetches SPA shell → splices OG tags → returns. That's extra latency + backend load for routes that don't need OG. Explicit rewrites bypass the backend for known app routes.

**Why catch-all to `/render/*`:** unknown `/{username}` paths need OG tags spliced into the SPA shell. The catch-all routes them through the backend, which handles the splice.

Hand-edit the known-routes list as you add routes. A CI check that greps router definitions against `render.yaml` is optional but nice.

**Render blueprint validator rejects self-rewrites.** A rewrite where `source` equals `destination` (e.g. `/index.html` → `/index.html`) is a no-op and now fails blueprint sync. Earlier guidance suggested adding `/index.html → /index.html` to stop the catch-all from looping; instead, order the rewrites so the catch-all `/*` comes last and the explicit SPA routes (`/login`, `/settings`, ...) match first. No self-rewrites needed.

## SPA shell cache (backend)

The `/render/*` endpoint fetches the built `index.html` from the static service, splices OG tags, returns modified HTML. To avoid refetching on every hit, cache with a double-check lock:

```python
_shell_cache = {"html": None, "fetched_at": 0.0}
_shell_lock = threading.Lock()
_TTL = 300  # 5 minutes

def _get_shell():
    now = time.monotonic()
    if _shell_cache["html"] and now - _shell_cache["fetched_at"] < _TTL:
        return _shell_cache["html"]
    with _shell_lock:
        # double-check after acquiring lock (prevents thundering herd)
        if _shell_cache["html"] and now - _shell_cache["fetched_at"] < _TTL:
            return _shell_cache["html"]
        html = httpx.get(f"{settings.FRONTEND_STATIC_URL}/index.html").text
        _shell_cache.update(html=html, fetched_at=now)
        return html
```

**Fallback HTML** if the static service is unreachable — so `/render/*` still returns *something* during a frontend outage.

## OG preview / bot routing

Detect bots via user-agent (see `security-baseline` for the BOT_AGENTS list). Two endpoints:

- `/og/{username}` — legacy; bot-vs-browser split (bot gets OG HTML, browser gets 302 to SPA).
- `/render/{username}` — preferred; serves SPA shell with OG tags spliced between markers, no user-agent split.

Insert OG markers in `index.html` at build time:

```html
<!-- OG:BEGIN -->
<meta property="og:title" content="..." />
<meta property="og:description" content="..." />
<meta property="og:image" content="..." />
<meta name="twitter:card" content="summary_large_image" />
<!-- OG:END -->
```

Backend finds these markers and replaces the content between them per username.

**Dynamic OG image:** generate SVG or PNG at `/og/{username}/image` — user avatar + theme colors + key profile data, 1200×630. Cache `max-age=3600`.

## Env vars (Render env groups)

- **Per-service env vars** declared in `render.yaml` with `sync: false` for sensitive values.
- **Actual values** stored in the Render dashboard (encrypted at rest). Ops-only access.
- **Env group** ties values to the service; updating the group re-deploys the service.
- **`.env.example`** in the repo with placeholder keys, no values.
- **`.env`** in `.gitignore`; populated locally from a 1Password/Bitwarden entry.

**Never commit values.** Even a stale dev secret in git history is a problem.

**Backend required vars:**
- `DATABASE_URL` (Supabase connection string)
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (admin operations)
- `FRONTEND_URL` (CORS)
- `FRONTEND_STATIC_URL` (SPA shell fetch for `/render/*`)
- `ENVIRONMENT` (`development` or `production`; gates `/docs`)
- Any third-party API keys (Unsplash, Resend, etc.)

**Frontend required vars** (all `VITE_*`, public):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

## Email (Resend)

- Resend SMTP or API, configured via `RESEND_API_KEY` env var.
- From address configured in Render dashboard + Resend (verified domain).
- Triggers: claim confirmation, email verification, report notifications, analytics digest, product updates.
- Per-user toggles: `email_product_updates`, `email_analytics_digest` — respected by the send function.
- Reset password: handled by Supabase (use their magic-link email).

## CI (GitHub Actions)

One workflow per service, run tests via `docker compose`:

```yaml
# .github/workflows/test-backend.yml
name: Backend Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run tests
        run: docker compose run --rm --no-deps -e DATABASE_URL=sqlite:// backend python -m pytest tests/ -v
```

```yaml
# .github/workflows/test-frontend.yml
name: Frontend Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run tests
        run: docker compose run --rm --no-deps frontend npm test
      - name: Typecheck + build
        run: docker compose run --rm --no-deps frontend sh -c "npx tsc -b && npm run build"
```

**Why Docker in CI:** same command that works locally works in CI. Zero "works on my machine" drift. Runners are slower than native but the determinism is worth it.

**CI must pass before merge** — GitHub branch protection rule on `main`.

## Images (BYTEA, no S3)

See `backend-fastapi` for the full pipeline. Summary:

- Store avatars as BYTEA in Postgres.
- Pillow normalize: center-crop, resize 512×512, JPEG quality=85.
- Serve at `/api/avatars/{user_id}` with `Cache-Control: public, max-age=3600`.
- HEIC supported via `pillow-heif`.

**Tradeoff:** DB grows with users. ~50KB × 100k users ≈ 5GB. Fine for most projects. Revisit if you host video or high-res images.

**When to move to S3/R2:**
- User-generated content beyond avatars (galleries, video).
- Per-user storage >1MB average.
- Backup/restore size becomes operationally painful.

## Managed Postgres egress reduction playbook

A managed Postgres (Supabase, Neon, RDS) that charges for egress will silently run up a bill if your ORM pulls large columns on every read. Run this checklist when egress jumps:

1. **Mark large columns `deferred=True`** at the ORM layer. BYTEA avatars, big TEXT docs, JSONB blobs. Callers that need them opt in via `undefer(...)`. See the `backend-fastapi` skill for the pattern and a regression test.
2. **Drop eager `selectinload` on relationships the endpoint sometimes discards.** If the locked branch of `get_by_username` returns `wallets=[]` / `socials=[]`, don't pre-load them.
3. **`load_only` on admin list joins** that render only one or two columns of a wide table.
4. **gzip middleware** on every FastAPI response — `GZipMiddleware(minimum_size=500)` cuts JSON/HTML payloads ~70%.
5. **Weak-ETag + 304** on image serve endpoints — `/api/avatars/{id}` shouldn't re-send bytes when the client already has them cached.
6. **Longer `Cache-Control`** on OG endpoints — `public, max-age=86400, stale-while-revalidate=604800` is reasonable for profile previews.
7. **Bot/crawler rate limits + robots.txt.** AI crawlers can generate significant volume on public endpoints.
8. **Diagnose before changing code.** If Render dashboard shows low outbound but the DB bill is high, the waste is Postgres→backend (pattern 1–3). If outbound is high, it's backend→client (pattern 4–6).

Regression tests per mitigation — these are the footguns that silently come back:
- Assert `User.avatar_data.deferred is True` (or the equivalent on your ORM).
- SQL cursor hook that asserts no `wallets.user_id` reference during a locked `get_by_username`.
- ETag test on `/api/avatars/{id}` — second request with `If-None-Match` returns 304.

## Backup & recovery

- **Supabase handles PITR + daily backups.** Free tier: 7 days of PITR. Paid tier: longer.
- **No app-level backup logic.** DB is the source of truth; migrations are in git; user uploads are in the DB.
- **Disaster recovery:**
  - DB corruption → restore via Supabase dashboard.
  - Lost DB → reprovision from migrations, re-provision pg_cron jobs, re-seed admin via CLI.
  - Lost secrets → recover from password manager, update Render env group, restart.

## Monitoring & observability

- **Liveness vs. health — split them.** `/api/liveness` is cheap, no DB, used by Render's health check (fires every few seconds). `/api/health` does deeper checks — DB `SELECT 1`, auth provider JWKS reachability — and is used by dashboards and manual diagnostics. Pointing Render at `/api/health` burns a DB connection per probe; under already-warm pool pressure it compounds.
- **`request_errors` table** for unhandled 5xx (see `backend-fastapi`).
- **Platform metrics** (DAU/WAU/MAU, unread feedback, pending reports, 24h errors) on an admin dashboard tile.
- **Structured JSON logs** to stdout → Render log aggregation → optionally shipped to Papertrail/Datadog.
- **Correlation IDs** (`x-request-id`) thread through logs + responses + error rows.

## What NOT to do

- ❌ Local Python/Node for dev — always `docker compose`.
- ❌ Manual `alembic upgrade head` as a separate deploy step — auto-run on startup.
- ❌ One Supabase project for dev and prod — separate, always.
- ❌ Commit secrets or real env values — `.env.example` only.
- ❌ Ship `render.yaml` with `sync: true` on sensitive keys — use the dashboard.
- ❌ Rely on a single retention mechanism for large tables — dual-enforce (cron + on-demand).
- ❌ Let unknown SPA routes hit the backend — explicit rewrites to `/index.html`.
- ❌ Skip the `/index.html` self-rewrite — the catch-all will loop.
- ❌ `sync: true` on `FRONTEND_URL` if it varies between staging/prod — wire it through the env group.

## When to deviate

- **Kubernetes / ECS / Fly**: when Render's limits bite (long-running jobs, custom networking, multi-region). Render is great until it isn't.
- **Redis**: for session store, rate-limit store, background job queue, pub/sub. Not needed until horizontally scaled.
- **Managed Postgres elsewhere (Neon, RDS)**: if Supabase's free tier is exhausted or you want a different set of features (branching, more regions).
- **CDN for assets (Cloudflare, Bunny)**: when static asset load becomes a bottleneck.
- **Separate observability stack (Datadog, Grafana Cloud, Axiom)**: when `request_errors` + stdout logs aren't enough.
- **Backup automation**: if Supabase's retention isn't long enough for your compliance needs.
