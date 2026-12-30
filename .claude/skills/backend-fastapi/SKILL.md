---
name: backend-fastapi
description: Apply proven FastAPI + SQLAlchemy + Alembic backend defaults from prior projects — thin routers + service layer, JWT/JWKS with auto-refresh, 404-not-403 ownership, Alembic on startup, global 5xx handler with correlation IDs, slowapi rate limiting, pytest with in-memory SQLite + auth override, BYTEA avatars. Use when scaffolding or extending a FastAPI backend so you don't re-derive these decisions.
disable-model-invocation: true
---

# Backend (FastAPI) Patterns

Reusable backend architecture decisions from a shipped FastAPI + SQLAlchemy + Alembic + Supabase stack. Apply as defaults when scaffolding a new backend or extending an existing one. Deviate only with a reason — and prefer patching this skill over adding a silent one-off exception.

## Philosophy

- **Thin routers, fat services.** Routers validate, translate, and dispatch. All DB access lives in `services/`.
- **Transactions are atomic and defensive.** Every `db.commit()` is wrapped in try/except with explicit `db.rollback()`.
- **Auth is a dependency, not a decorator.** `get_current_user` / `get_optional_user` / `get_admin_user`.
- **Ownership mismatches return 404, not 403.** Don't leak resource existence.
- **Errors are observable.** Correlation IDs thread through logs; unhandled 5xx write to `request_errors` with traceback; client gets only a generic message.
- **Tests run fast.** In-memory SQLite + dependency overrides. Fresh schema per test.

## Directory layout

```
backend/
├── app/
│   ├── main.py              # FastAPI app, middleware, lifespan (migrations)
│   ├── config.py            # Pydantic BaseSettings (env vars)
│   ├── database.py          # engine, SessionLocal, get_db
│   ├── models.py            # All SQLAlchemy ORM classes in one file
│   ├── schemas/
│   │   └── __init__.py      # All Pydantic DTOs, enums, validators
│   ├── auth.py              # JWT verification + dependencies
│   ├── limiter.py           # slowapi Limiter singleton
│   ├── logging_config.py    # JSON formatter, request_id ContextVar
│   ├── routers/             # One file per domain
│   └── services/            # One file per domain
├── alembic/versions/        # Sequentially numbered migrations
├── tests/                   # pytest, in-memory SQLite
├── scripts/set_admin.py     # CLI to bootstrap first admin
├── requirements.txt
├── requirements-dev.txt
└── Dockerfile
```

One file per domain on both sides (`routers/wallets.py` + `services/wallets.py`). Schemas start in one `__init__.py`; split into `admin.py` etc. only when a module grows past ~300 lines.

## Auth (JWT/JWKS)

Use ES256 JWT (Supabase-style). Cache JWKS in-memory; refresh on `kid` miss.

```python
# auth.py
_jwks_cache: dict = {"keys": [], "fetched_at": 0.0}
_JWKS_CACHE_TTL = 3600

def _get_jwks():
    now = time.monotonic()
    if _jwks_cache["keys"] and now - _jwks_cache["fetched_at"] < _JWKS_CACHE_TTL:
        return _jwks_cache["keys"]
    keys = httpx.get(f"{settings.SUPABASE_URL}/auth/v1/.well-known/jwks.json").json()["keys"]
    _jwks_cache.update(keys=keys, fetched_at=now)
    return keys

def _decode(token):
    header = jwt.get_unverified_header(token)
    keys = _get_jwks()
    key = next((k for k in keys if k["kid"] == header["kid"]), None)
    if not key:
        _jwks_cache["fetched_at"] = 0  # force refresh on kid miss
        key = next(k for k in _get_jwks() if k["kid"] == header["kid"])
    return jwt.decode(
        token, key,
        algorithms=["ES256"],
        audience="authenticated",
        issuer=f"{settings.SUPABASE_URL}/auth/v1",   # pin the issuer
    )
```

**Why:** 1-hour TTL keeps verification local. `kid`-miss refresh handles key rotation immediately (not at TTL expiry) — tokens signed by a new key work the moment they arrive. Pinning `issuer` prevents sibling-project token replay (every Supabase project ships the same `aud=authenticated`). `jose` raises `JWTClaimsError` on mismatch; map to 401.

**Three dependencies, not decorators:**

```python
def get_current_user(db: Session = Depends(get_db), creds = Depends(security)) -> User:
    # raises 401 on missing/invalid/expired/unverified-email
def get_optional_user(db: Session = Depends(get_db), creds = Depends(security)) -> User | None:
    # returns None on any failure, never raises
def get_admin_user(user = Depends(get_current_user)) -> User:
    # raises 403 if not user.is_admin
```

**Email verification gate:** treat email as verified unless `user_metadata.email_verified == False` explicitly. OAuth providers omit the claim; they're trusted. Blocks only unverified email/password signups.

**Throttle `last_login_at` updates to 1-hour granularity.** Wrap in try/except/rollback — a failed login-time write must not break auth.

## Authorization (ownership)

Always enforce ownership via a dual-key query in the service. Always 404 on mismatch.

```python
def get_owned(db, wallet_id, user_id) -> Wallet | None:
    return db.query(Wallet).filter(
        Wallet.id == wallet_id,
        Wallet.user_id == user_id,
    ).first()
```

Router raises 404 if `get_owned` returns `None`. **Never return 403** — 403 confirms the resource exists, enabling enumeration. 404 hides both "doesn't exist" and "isn't yours."

Use `/api/users/me` for owner-scoped mutations (never accept the owner's `user_id` in the path — substitution attacks).

Public endpoints (analytics `track`, avatar serve, OG, username lookup) are fine — just validate inputs and rate limit.

**Batch the ownership check for list endpoints.** The naive pattern — calling `viewer_has_profile_access(db, viewer, item.owner_id)` per item in a list — fires a fresh allowlist SELECT per row (classic N+1). Provide a `_batch` variant that collapses to one `IN` query, and have the per-row helper delegate through it so the access rules live in one place:

```python
def viewer_has_profile_access_batch(db, viewer_id, owner_ids: list) -> set:
    """Returns the subset of owner_ids the viewer can see."""
    # one SELECT over (owner_id IN (...)) joined with allowlist / visibility rules
    ...

def viewer_has_profile_access(db, viewer_id, owner_id) -> bool:
    return owner_id in viewer_has_profile_access_batch(db, viewer_id, [owner_id])
```

Share a single `_build_items` helper between list + reorder endpoints so the N+1 can't sneak back into one branch. Regression-test with a SQL cursor hook that asserts ≤1 allowlist query across N allowlist-mode items.

## Service layer

Services own all DB access. Routers *never* `db.query(...)` directly.

```python
# services/wallets.py
def create(db, user_id, data) -> Wallet:
    wallet = Wallet(user_id=user_id, **data.dict())
    db.add(wallet)
    try:
        db.commit()
        db.refresh(wallet)
        return wallet
    except SQLAlchemyError:
        db.rollback()
        raise
```

Every mutation commits. No multi-statement transactions span service calls — compose by chaining services, not by sharing sessions across them.

For replace-all operations (e.g., rewrite a user's social list, allowlist), delete + insert in the same service function, commit once. If insertion fails, the whole thing rolls back atomically.

## Error handling (global 5xx handler)

Register a FastAPI exception handler that writes to `request_errors` and returns a generic message.

```python
@app.exception_handler(Exception)
async def _unhandled(request, exc):
    rid = request_id_var.get("-")
    logger.exception("unhandled error", extra={"request_id": rid})
    try:
        user_id = _try_extract_user_id(request)  # best-effort from Bearer token
        db = SessionLocal()
        db.add(RequestError(
            method=request.method[:10],
            path=str(request.url.path)[:500],
            status_code=500,
            message=f"{type(exc).__name__}: {exc}"[:2000],
            traceback=traceback.format_exc()[:8000],
            query_string=str(request.url.query)[:2000],
            user_agent=(request.headers.get("user-agent") or "")[:500],
            user_id=user_id,
            request_id=rid[:50],
        ))
        db.commit()
    except Exception:
        pass  # NEVER cascade an error from the error handler
    return JSONResponse({"detail": "Internal Server Error"}, status_code=500)
```

Client gets only `{"detail": "Internal Server Error"}` — the admin UI queries `request_errors` for tracebacks. Every field is explicitly truncated.

**Retention: 10 days, dual-enforced** — purge on every admin fetch AND a `pg_cron` job (`0 3 * * *` UTC). To provision on a fresh DB:

```sql
CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.schedule(
  'purge-request-errors',
  '0 3 * * *',
  $$DELETE FROM request_errors WHERE created_at < now() - interval '10 days'$$
);
```

## Correlation IDs

Middleware generates a 12-char hex UUID if `x-request-id` is absent, stashes in a `ContextVar`, returns it on the response.

```python
request_id_var: ContextVar[str] = ContextVar("request_id", default="-")

@app.middleware("http")
async def request_logging(request, call_next):
    rid = request.headers.get("x-request-id") or uuid.uuid4().hex[:12]
    request_id_var.set(rid)
    response = await call_next(request)
    response.headers["x-request-id"] = rid
    return response
```

JSON formatter reads the ContextVar. Every log line, every `request_errors` row, and every response carries the same ID. Make the admin UI surface it so support can trace a user-reported bug end-to-end.

## Middleware stack (order matters)

Response flows reverse the request order. Add in this order:

1. **SecurityHeadersMiddleware** (custom) — sets CSP, X-Frame-Options, HSTS, Referrer-Policy, X-Content-Type-Options.
2. **RequestLoggingMiddleware** (custom) — correlation ID + timing.
3. **CORSMiddleware** — locked to `settings.FRONTEND_URL`, `allow_credentials=True`.

Path-aware CSP for SPA routes (see `security-baseline` skill for full details).

## Rate limiting

slowapi, IP-based key, in-memory storage, 100/min default.

```python
limiter = Limiter(
    key_func=get_remote_address,
    default_limits=["100/minute"],
    storage_uri="memory://",
)
```

Per-route overrides via `@limiter.limit("20/minute")`. Strict limits (10/min) on user-generated content that can't be rate-limited upstream (reports, feedback). Memory backend is fine for single-process; swap to Redis (`storage_uri="redis://..."`) once horizontally scaled.

Trust the **rightmost** entry in `X-Forwarded-For` (the proxy you control, e.g., Render). Never trust `X-Real-IP` from the client.

## Database (SQLAlchemy + Alembic)

- **UUIDs as PKs** for user-facing rows; integer auto-increment for high-volume event tables (`PlatformEvent`, `RequestError`).
- **Indexes** on FKs, sort keys (`user_id, sort_order`), and event lookups (`created_at`, `event_type + created_at`).
- **Timestamps**: `DateTime(timezone=True)`, `server_default=now()`, `onupdate=utcnow()`.
- **Pool**: `pool_size=10`, `max_overflow=20`, `pool_pre_ping=True`, `pool_timeout=30`. Server statement_timeout=30s.
- **Session dependency**: `get_db()` yields one session per request; no globals.

**Run Alembic on startup** (FastAPI lifespan):

```python
def _run_migrations():
    if _tables_exist(engine) and not _alembic_version_exists(engine):
        command.stamp(alembic_cfg, "001")  # legacy DB, catch up
    command.upgrade(alembic_cfg, "head")
```

**Why:** container restarts always converge to `head`. Stamp-if-pre-existing handles legacy DBs without manual intervention. Tests stub this out.

**Cascade rules:**
- User deletion cascades to wallets, socials, favourites, events (they only make sense with the user).
- Reporter FK on moderation rows uses `ON DELETE SET NULL` — keep the audit trail even if the reporter's account vanishes.

## Pydantic validation

- **Enums** for categorical fields (`event_type`, `report_reason`). Rejects invalid values with 422 at parse time, no runtime branching.
- **HTML rejection** on free-text user input (display names, labels):
  ```python
  _HTML_TAG_RE = re.compile(r"<[^>]+>")
  def _reject_html(v):
      if v and _HTML_TAG_RE.search(v):
          raise ValueError("HTML tags are not allowed")
      return v
  ```
- **Length caps** on every string field (don't trust the column alone). Avatar/cover URLs: regex `^(https?://|/api/avatars/)` — rejects `javascript:` and other XSS vectors.
- **Max-length on list bodies** (`max_length=50`) to prevent bulk-post abuse.

## Admin

Single `is_admin: bool` column. No role table until you actually need roles (past ~3 privilege tiers).

**Service-layer guards (non-negotiable):**
- Cannot change your own admin status (locks you out).
- Cannot revoke the last admin (same).
- Cannot self-delete via admin portal (self-delete only via `/api/users/me`).

Log every admin action with actor + target + action to stdout (JSON).

Bootstrap the first admin via a CLI script (`scripts/set_admin.py`) that takes username or email — not via a seed migration (so staging and prod don't both get the same hardcoded admin).

## Images (BYTEA)

Store avatars in Postgres as BYTEA. Skip S3 unless you have a real reason.

**Pipeline:**
1. Validate content-type (`image/*`) AND magic bytes.
2. Enforce size limit (5MB).
3. Pillow: `convert("RGB")`, center-crop to square, resize to 512×512 Lanczos, save JPEG quality=85 optimize=True.
4. Store bytes in `avatar_data`, set `avatar_url = f"/api/avatars/{user.id}"`.
5. Register `pillow_heif` opener for iPhone HEIC.

**Serve endpoint:** `Cache-Control: public, max-age=3600, must-revalidate`.

**Tradeoff:** DB grows linearly with users. ~50KB/avatar × 100k users ≈ 5GB. Fine for most projects. Revisit if you're hosting video or high-res galleries.

**Cap Pillow at 10M pixels** at import time (`Image.MAX_IMAGE_PIXELS = 10_000_000`) — Pillow's default ~89M cap lets a small crafted PNG decode into a multi-GB pixel buffer. See the `security-baseline` skill for the regression test pattern.

## Deferred columns for large blobs

If a single model has a large column (BYTEA avatar, TEXT document body, JSONB blob) that most callers don't read, mark it deferred so SQLAlchemy excludes it from default SELECTs:

```python
class User(Base):
    __tablename__ = "users"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    username: Mapped[str] = mapped_column(String(64), index=True)
    avatar_data: Mapped[bytes | None] = mapped_column(LargeBinary, deferred=True)
    avatar_content_type: Mapped[str | None] = mapped_column(String(64))
```

Callers that actually need the bytes opt in via `undefer`:

```python
user = db.query(User).options(undefer(User.avatar_data)).filter_by(id=uid).first()
```

**Why:** Without `deferred=True`, every code path that touches `User` pulls the BYTEA — profile lookup, OG render, admin tables, auth, favourites, reports. At ~100KB/avatar × thousands of requests/day, that's gigabytes of wasted Postgres→backend egress per month. The one-line mapper change moves the load off the hot path.

**Pair with `load_only` on admin list endpoints** that join large tables but render only a couple of columns:

```python
errors = (
    db.query(RequestError)
    .join(User, RequestError.user_id == User.id, isouter=True)
    .options(load_only(User.username, User.email))   # skip avatar_data + everything else
    .order_by(RequestError.created_at.desc())
    .limit(100).all()
)
```

**Regression-test the mapper config directly** so nobody silently flips `deferred` back to False:

```python
def test_user_avatar_data_column_is_deferred():
    col = User.__mapper__.columns["avatar_data"]
    assert col.deferred is True  # or inspect the Mapped[]'s deferred group
```

## Don't lazy-load relationships the endpoint discards

A common waste: `get_by_username` eager-loads `wallets` and `socials` via `selectinload`, but the router returns `wallets=[]` / `socials=[]` on the locked-profile branch. Two wasted IN queries to Postgres per denied view. Under bot/crawler volume this compounds.

**Drop the eager load; let the granted branch lazy-load via the relationship's natural ordering:**

```python
def get_by_username(db, username):
    return db.query(User).filter_by(username=username).first()
    # no .options(selectinload(...)) — the granted branch will touch wallets/socials
```

Regression-test with a SQLAlchemy `before_cursor_execute` hook: seed a Wallet + Social so "zero queries" can't pass trivially, then assert the locked branch emits no `wallets.user_id` / `socials.user_id` reference.

## Health vs. liveness

Split the two:

- **`/api/liveness`** — cheap, no DB. Returns `{"status": "ok"}`. This is what Render's health check hits every few seconds. Keep it synchronous and fast.
- **`/api/health`** — deeper checks: DB `SELECT 1`, auth provider JWKS reachability, any critical external dependency. Used by dashboards and manual diagnostics.

If you point Render at `/api/health`, every probe burns a DB connection; under an already-warm pool it's fine, under connection pressure it adds fuel to the fire.

## Don't coerce legitimate zero values

`user.cover_photo_position or 50` silently replaces `position=0` (top of image) with `50` on every response, so the user's saved "top" position reverts to "center" after every refresh. Use an explicit `is not None` check:

```python
cover_photo_position=(
    user.cover_photo_position
    if user.cover_photo_position is not None
    else 50
),
```

Same trap for `count or 100`, `quantity or 1`, etc. Anywhere the valid range includes `0` (or `""`, or `False`), the `or` default is wrong.

## Testing

In-memory SQLite + dependency overrides. Tests run in seconds.

```python
# conftest.py
engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)

@pytest.fixture(autouse=True)
def _setup_tables():
    Base.metadata.create_all(engine)
    yield
    Base.metadata.drop_all(engine)

def _make_auth_override(user_id):
    def _override(db=Depends(get_db)):
        return db.query(User).filter_by(id=user_id).first()
    return _override

@pytest.fixture
def auth_client(test_user):
    app.dependency_overrides[get_current_user] = _make_auth_override(test_user.id)
    yield TestClient(app)
    app.dependency_overrides.pop(get_current_user, None)
```

Provide three clients: `client` (unauth), `auth_client` (as test_user), `second_auth_client` (as second_user for cross-user isolation tests). Override `get_optional_user` separately.

**Why SQLite:** tests run in <5s, zero I/O, zero container spin-up. Loses: Postgres-specific features (array ops, JSONB indexing, pg_cron). If you rely on those, add a small integration-test layer that hits real Postgres.

## Event tracking

Two event tables:
- `AnalyticsEvent` — per-profile user interactions (page view, wallet copy, etc.).
- `PlatformEvent` — platform-wide funnel (landing_view, login, signup, claim).

Gate `landing_view` on a `site_settings.tracking_enabled` boolean (admin toggle). Always record conversion events — funnel accuracy beats toggle purity.

Silently drop events from viewers lacking access to the profile (prevents stat-padding on locked profiles) and from owners viewing their own profile (prevents self-inflation).

Use a `_get_or_create_settings` pattern for singleton settings rows, catching `IntegrityError` on race and re-fetching (the PK=1 unique constraint is the lock).

## Step-up auth for sensitive mutations

For irreversible mutations (deleting wallets, changing auth settings), support an optional `require_wallet_password` flag on the user. When set, mutation endpoints require an `X-Password-Confirm` header — verified against Supabase's token endpoint.

Disabling the flag also requires the password. Rationale: a stolen session token must not be enough to drain wallets or weaken controls.

## What NOT to do

- ❌ Direct `db.query(...)` in routers — always go through services.
- ❌ Return 403 for ownership mismatch — use 404.
- ❌ Expose tracebacks to clients — store them, serve a generic message.
- ❌ `allow_origins=["*"]` with `allow_credentials=True` — browsers reject anyway.
- ❌ Store passwords, sessions, or API keys yourself — delegate to the auth provider.
- ❌ Hardcode a bootstrap admin in a seed migration — use a CLI script.
- ❌ Let `request_errors` grow unbounded — retention is mandatory.
- ❌ Swallow the exception in the global error handler's own try block and let it cascade — always `except: pass` there.

## When to deviate

- **Microservice split**: when a domain has independent data + scaling profile. Until then, one app.
- **Role system**: past ~3 privilege tiers, replace `is_admin: bool` with a `roles` table.
- **Redis rate limiter**: once horizontally scaled behind a load balancer.
- **S3 avatars**: if you host video or >1MB images.
- **Real integration tests**: if you use Postgres-specific features (`jsonb`, array ops, pg_cron) in critical paths.
