---
name: security-baseline
description: Apply proven security defaults for web apps — JWT/JWKS with issuer + audience pinning, SSRF guards on outbound fetches, non-root containers, image-bomb caps, dual-key ownership (404 not 403), CORS locked to FRONTEND_URL, path-aware CSP + HSTS preload, slowapi rate limiting, admin self-demotion + last-admin guards, Pydantic HTML reject + length caps, global 5xx handler with correlation IDs + 10-day retention, structured report moderation, step-up auth for sensitive mutations, AI-crawler blocklist, RLS deny-all on managed Postgres. Use when defining security posture for a new web app or hardening an existing one.
disable-model-invocation: true
---

# Security Baseline

Security defaults distilled from a shipped web app. Every item was chosen to close a real class of attack or leak — no checkbox security. Use as a minimum bar for any new project. Most items have deeper treatment in `backend-fastapi` and `deploy-infra`; this skill is the security-focused digest + rationale.

## Philosophy

- **Fail closed.** When in doubt, 404. Don't leak existence, don't reveal internals, don't return debugging info to clients.
- **Defense in depth.** Rate limit + input validation + auth + authorization + CSP + HSTS. Any one of them can fail without catastrophe.
- **Observable by default.** Correlation IDs thread through every log, every error row, every response. A user-reported bug should always be diagnosable.
- **Retention is security.** Error tables, analytics events — anything with traceback or PII — must have a purge schedule baked in at design time, not retrofitted after the table grows.
- **Step-up auth for the irreversible.** Session tokens can leak. Irreversible actions (delete wallet, weaken auth) require a fresh password confirm.
- **Secrets never leave the vault.** Env vars in the deploy platform, not in git, not in `render.yaml`, not in Docker images.

## Auth (JWT via JWKS)

Use the ES256 JWT family (Supabase). Cache JWKS in-memory; refresh on `kid` miss:

```python
_jwks_cache = {"keys": [], "fetched_at": 0.0}
_JWKS_CACHE_TTL = 3600  # 1 hour

def _decode(token):
    header = jwt.get_unverified_header(token)
    keys = _get_jwks()
    key = next((k for k in keys if k["kid"] == header["kid"]), None)
    if not key:
        _jwks_cache["fetched_at"] = 0   # force refresh on rotation
        key = next(k for k in _get_jwks() if k["kid"] == header["kid"])
    return jwt.decode(
        token, key,
        algorithms=["ES256"],
        audience="authenticated",
        issuer=f"{settings.SUPABASE_URL}/auth/v1",   # pin the issuer
    )
```

**Why:** 1-hour TTL keeps verification local. `kid`-miss refresh handles key rotation within seconds (not at TTL expiry).

**Pin the issuer, not just the audience.** Every Supabase project emits ES256 JWTs with the same `aud=authenticated` and the same JWKS format — without `iss` verification a token from a sibling or compromised project could be replayed against your app. `jose` raises `JWTClaimsError` on mismatch; map it to 401.

**Three dependencies:**
- `get_current_user` — required, raises 401 on missing/invalid/unverified-email.
- `get_optional_user` — returns `None`, never raises (for public endpoints with optional personalization).
- `get_admin_user` — wraps `get_current_user`, raises 403 on `is_admin=False`.

**Email verification gate** — treat email as verified unless the `email_verified` claim is explicitly `False`. OAuth providers omit it; they're trusted.

**Throttle login tracking** to 1-hour granularity. Wrap in try/except/rollback — a failed write must not break auth.

## Authorization: 404-not-403 ownership

Enforce ownership with a dual-key query; return 404 on mismatch:

```python
def get_owned(db, wallet_id, user_id):
    return db.query(Wallet).filter(
        Wallet.id == wallet_id,
        Wallet.user_id == user_id,
    ).first()
# Router raises 404 if this returns None
```

**Why 404, not 403:** 403 confirms the resource exists, enabling enumeration of UUIDs or usernames. 404 hides both "doesn't exist" and "not yours."

**Use `/me` for owner-scoped writes.** `PATCH /api/users/me`, not `PATCH /api/users/{user_id}` — prevents substitution attacks even if an attacker gets a victim's token.

**Public endpoints are fine** — analytics track, avatar serve, OG, username lookup. Validate inputs, rate limit, and silently drop anything suspicious (e.g., analytics events from viewers who can't see the profile).

**Visibility tiers** for profiles: `public` / `allowlist` / `private`. Admin override for restricted views must be explicit (`admin_override: true` in the response so the UI can show it was not a normal fetch).

## CORS

Single-origin whitelist, exact match to the deployment `FRONTEND_URL`:

```python
ALLOWED_ORIGINS = [settings.FRONTEND_URL]

app.add_middleware(CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)
```

**Never** `allow_origins=["*"]` with `allow_credentials=True`. Browsers reject the combination anyway, and the attempt signals an unlocked surface.

## Security headers (path-aware CSP)

Custom middleware sets on every response:

- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` (2 years, preload)

**Path-aware CSP** — the default is strict; exceptions are narrow:

```python
if request.url.path.startswith('/embed/'):
    response.headers["Content-Security-Policy"] = "frame-ancestors *"
    # intentionally embeddable anywhere
elif request.url.path.startswith('/render/'):
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["Content-Security-Policy"] = "frame-ancestors 'self'"
else:
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
```

**Why:** API and asset routes should never render in a frame or load external resources. `/embed/*` is intentionally embeddable (public embed widget). `/render/*` serves the SPA shell with dynamic OG tags and may be same-origin framed (landing page demos). Everything else is locked.

HSTS preload means the browser refuses HTTP to this host for 2 years even before the user visits — effective against downgrade attacks on first contact.

## Rate limiting

slowapi with IP-based key, 100/min default, per-route overrides:

```python
limiter = Limiter(
    key_func=get_remote_address,
    default_limits=["100/minute"],
    storage_uri="memory://",
)
```

**Tighter limits** on user-generated content that can't be rate-limited upstream:
- Reports: `10/min` (prevents report spam).
- Feedback: `10/min`.
- Admin mutations: `20/min` or `30/min`.
- Avatar upload: `20/min`.

**Trust the rightmost `X-Forwarded-For` entry** — the proxy you control (e.g., Render). Never trust `X-Real-IP` from a client; it's spoofable.

Memory backend is fine for a single process. Swap to Redis (`storage_uri="redis://..."`) once horizontally scaled.

## SSRF on outbound fetches

Any backend code that calls `httpx.get(user_supplied_url)` is a candidate SSRF vector — an attacker can point it at `http://169.254.169.254/...` (AWS/GCP metadata IMDS) and exfiltrate IAM credentials. Render sits on AWS; treat every hosted backend as if cloud metadata is reachable.

**Two layers of defense:**

1. **`_is_safe_public_url` guard before every `httpx.get`:**

```python
from ipaddress import ip_address
import socket
from urllib.parse import urlparse

_URL_CACHE: dict[str, bool] = {}

def _is_safe_public_url(url: str) -> bool:
    if url in _URL_CACHE:
        return _URL_CACHE[url]
    try:
        p = urlparse(url)
        if p.scheme not in ("http", "https") or not p.hostname:
            return _cache(url, False)
        # literal IP? check directly
        try:
            ip = ip_address(p.hostname)
            return _cache(url, _is_public(ip))
        except ValueError:
            pass
        # resolve all addresses; reject if ANY is non-public
        infos = socket.getaddrinfo(p.hostname, None)
        for info in infos:
            ip = ip_address(info[4][0])
            if not _is_public(ip):
                return _cache(url, False)
        return _cache(url, True)
    except Exception:
        return _cache(url, False)

def _is_public(ip) -> bool:
    # Explicitly reject IPv4-mapped IPv6 (::ffff:127.0.0.1 etc.)
    if ip.version == 6 and ip.ipv4_mapped:
        return _is_public(ip.ipv4_mapped)
    return not (
        ip.is_private or ip.is_loopback or ip.is_link_local or
        ip.is_multicast or ip.is_reserved or ip.is_unspecified
    )
```

2. **`follow_redirects=False`** on every outbound `httpx.get` — a public CDN redirect to a private host on hop 2 otherwise bypasses the hop-1 guard.

3. **Cache `False` for blocked URLs** so repeated bad calls don't re-resolve DNS.

4. **Narrow the Pydantic URL regex** to only the shape you actually need. If the upload flow always writes an internal serve path (`/api/avatars/{uuid}`), the `avatar_url` regex should be `^/api/avatars/[A-Za-z0-9\-]+$` — not `^(https?://|/api/avatars/)`. External URLs can't enter the DB to begin with.

**Residual TOCTOU:** between your `getaddrinfo` and httpx's connect, DNS can rebind. Accept this if the failure mode is cosmetic (OG image doesn't render) and the timeout is short (3s). If the outbound call touches billing, storage, or user data, use a dedicated SSRF library (e.g. `advocate` for requests) or a mesh-level egress policy.

## Container hardening

**Never run the backend as root in production.** If uvicorn or any dependency ever catches an RCE or path-write bug, root-in-container hands the attacker the full filesystem plus any bind mounts.

```dockerfile
FROM python:3.11-slim
RUN groupadd -g 1001 app && useradd -u 1001 -g app -s /usr/sbin/nologin -M app
WORKDIR /app
COPY --chown=app:app requirements.txt ./
RUN pip install -r requirements.txt
COPY --chown=app:app app ./app
COPY --chown=app:app alembic ./alembic
COPY --chown=app:app alembic.ini ./
USER app
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

Verify with `docker compose run --entrypoint "" backend id` → expect `uid=1001(app)`. The whole test suite running under uid 1001 self-validates the change.

## Image decompression bomb cap

Pillow's default `MAX_IMAGE_PIXELS` is ~89 million — a crafted small PNG (highly-compressed solid color, say 50KB) can decode into a multi-gigabyte pixel buffer and OOM the worker. Cap it at creation time:

```python
# services/users.py (or wherever Pillow is imported for user-uploaded images)
from PIL import Image
Image.MAX_IMAGE_PIXELS = 10_000_000  # 10 megapixels is plenty for avatars/covers
```

Regression test with two assertions: (a) the cap is set and `≤ 10_000_000`, (b) monkeypatch it to 1000 and assert `Image.open(...)` raises `Image.DecompressionBombError` on a crafted input.

## Managed Postgres: RLS deny-all default

If you use Supabase (or any Postgres where the anon role has table access via the auto-generated REST API), enable Row-Level Security with a **deny-all** default on every public table — even tables your backend never exposes via the anon API. The backend uses the service-role key which bypasses RLS, so your app keeps working; but a mis-scoped anon key can't read anything.

```sql
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
-- no policy = deny all for non-service-role callers
```

Repeat for every public schema table. The one-liner per table is cheap insurance against the day someone accidentally ships the anon key into a context that can reach the REST API.

## Bot & AI-crawler policy

Decide deliberately whether your content should train language models. Most apps with user-generated content should say "no." A `frontend/public/robots.txt`:

```
# AI training crawlers — blocked
User-agent: GPTBot
User-agent: ClaudeBot
User-agent: PerplexityBot
User-agent: Bytespider
User-agent: CCBot
User-agent: Google-Extended
User-agent: Amazonbot
User-agent: Applebot-Extended
User-agent: Meta-ExternalAgent
Disallow: /

# Legitimate search / social preview — allowed
User-agent: Googlebot
User-agent: Bingbot
User-agent: Twitterbot
User-agent: facebookexternalhit
User-agent: LinkedInBot
Allow: /

# Everyone else — slow them down
User-agent: *
Crawl-delay: 10
Allow: /
```

**Sitemap should list only marketing surfaces** (`/`, `/login`, `/signup`, `/help`) — deliberately **omit user profile URLs** so the sitemap isn't an enumeration list of your entire user base.

Robots.txt is advisory, not enforced. Pair with rate limits and bot detection for endpoints where traffic matters.

## Admin controls

**Single `is_admin: bool`** column. No roles until you have ≥3 privilege tiers.

**Service-layer guards (non-negotiable):**

```python
def set_admin_status(db, target_id, is_admin, *, acting_admin_id):
    if target_id == acting_admin_id:
        raise AdminActionError("Cannot change your own admin status")
    if not is_admin and _count_admins(db) <= 1:
        raise AdminActionError("Cannot revoke the last admin")
    # ... apply
```

- Cannot change your own admin status (lock-out prevention).
- Cannot revoke the last admin (same).
- Cannot self-delete via admin portal (self-delete allowed only via `/api/users/me`).

**Log every admin action** — actor username + actor id, target user + target id, action, timestamp — to stdout as structured JSON. These lines are your audit trail; treat them as retained evidence.

**Bootstrap via CLI** (`scripts/set_admin.py`) taking username or email — not via a seed migration, so staging and prod don't share the same hardcoded admin.

## Input validation (Pydantic)

- **Enums** for categorical fields. 422 at parse time, no runtime checks.
- **HTML rejection** on display names and labels:

```python
_HTML_TAG_RE = re.compile(r"<[^>]+>")
def _reject_html(v):
    if v and _HTML_TAG_RE.search(v):
        raise ValueError("HTML tags are not allowed")
    return v
```

- **Length caps** on every string field, even if the column has a cap — defense in depth.
- **URL validation**: `pattern=r'^(https?://|/api/avatars/)'` — rejects `javascript:` and other XSS vectors.
- **List-body max_length** (e.g., `max_length=50` for social-replace requests) — prevents bulk-post abuse.
- **Free-text fields** (feedback, report details) allow any printable char but reject HTML tags. No markdown sanitization; render as `<p>{text}</p>` escaped.

## Error handling (no leak to client)

Global 5xx handler:
1. Logs the exception with the current request's correlation ID.
2. Best-effort extracts `user_id` from the Bearer token (so you can correlate even if the route wasn't authenticated).
3. Writes a `RequestError` row — method, path (500 chars), status, message (2000), traceback (8000), query (2000), user_agent (500), user_id, request_id (50). All explicitly truncated.
4. Returns `{"detail": "Internal Server Error"}` to the client.
5. The error-handler body is itself wrapped in `try: ... except: pass` so a DB write failure during error logging doesn't cascade.

**Client never sees tracebacks.** Admin UI queries `request_errors`. Every response carries `x-request-id` so support can correlate a user-reported bug to the right row.

**Retention: 10 days, dual-enforced.** Admin endpoint purges stale rows on every fetch, AND a `pg_cron` job runs nightly (`0 3 * * *` UTC). Two independent purges means the table never grows past ~10 days even if one enforcement fails.

Provision:

```sql
CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.schedule(
  'purge-request-errors',
  '0 3 * * *',
  $$DELETE FROM request_errors WHERE created_at < now() - interval '10 days'$$
);
```

## Correlation IDs

Middleware generates a 12-char hex UUID if `x-request-id` is absent; stashes in a `ContextVar`; returns it on the response. JSON log formatter reads from the ContextVar.

Every log line, every `request_errors` row, every response header has the same ID. Admin UI surfaces it so support can trace end-to-end.

## Content moderation (reports)

Structured report system with status workflow, not free-text complaints:

- **Reasons enum:** `spam`, `impersonation`, `scam`, `inappropriate`, `harassment`, `other` (enforced at Pydantic layer).
- **Details text** (max 1000 chars) optional.
- **Status states:** `pending` → `reviewed` → `dismissed`. No `deleted` status — use hard DELETE (with rate limit).
- **Self-report prevention** at service layer: `if target.id == reporter_id: raise`.
- **Unknown username:** 404 (same as any profile 404 — don't leak existence).
- **Reporter FK** uses `ON DELETE SET NULL` so deleted reporters don't cascade the report away — retain the report for moderation history.
- **Reported FK** uses `CASCADE` — if the profile is gone, the report is moot.

Admin UI: filter tabs by status (pending/reviewed/dismissed), bulk actions (mark-reviewed, dismiss, delete). Rate-limit admin status changes (e.g., 60/min).

## Password confirmation for irreversible mutations

User flag: `require_wallet_password: bool`. When true, mutation endpoints (create/update/delete/reorder wallets) require an `X-Password-Confirm` header. The backend re-verifies the password against the auth provider's token endpoint.

**Disabling the flag also requires the password.** A stolen session token must not be enough to weaken the lock.

**Why:** session tokens live in localStorage and can be exfiltrated via XSS (yes, CSP helps; no, it's not perfect). Step-up auth closes the gap for actions a user would want extra assurance on.

## Images (BYTEA, validated)

- Content-type header check (`image/*`) AND magic-bytes check. Content-type is client-supplied; magic bytes aren't.
- Size limit (5MB) enforced in the endpoint.
- Pillow normalization: `convert("RGB")` strips alpha (and runs HEIC decode via `pillow_heif`); center-crop; resize 512×512 Lanczos; JPEG quality=85 optimize=True.
- Store bytes in `avatar_data` BYTEA, content-type in `avatar_content_type`. `avatar_url = f"/api/avatars/{user.id}"` always.
- **URL regex on the Pydantic schema:** `^(https?://|/api/avatars/)`. Rejects `javascript:`, `data:`, and friends.

## Bot detection + SPA routing

OG preview: detect bots via user-agent (`BOT_AGENTS` list: twitterbot, facebookexternalhit, linkedinbot, slackbot, discordbot, telegrambot, whatsapp, googlebot, bingbot, imessagebot, applebot, embedly, showyoubot, outbrain, pinterestbot).

**Two-route strategy** (see `deploy-infra` for the full `render.yaml` picture):

- `/og/{username}` — legacy; bot-vs-browser split (bot gets OG HTML, browser gets redirect).
- `/render/{username}` — preferred; serve the SPA shell with OG tags spliced between `<!-- OG:BEGIN -->` / `<!-- OG:END -->` markers. No user-agent branching. Browsers hydrate normally; bots read the splice.

**Shell caching with double-check locking** (5-min TTL, threading lock) prevents thundering-herd refetch. Fallback HTML if the static service is unreachable.

**`render.yaml` explicit SPA rewrites** for known app routes (`/login`, `/settings`, `/analytics`, ...) — bypass backend proxy, serve SPA directly. Without these, every SPA-route request would hit `/render/*`, adding unnecessary backend load and latency. Catch-all `/*` → `/render/*` for unknown `{username}` paths.

## Secret management

- **Environment variables** loaded via Pydantic `BaseSettings`. Required fields explicit; defaults for local dev only.
- **`.env.example`** committed with placeholder keys (not values). Real `.env` in `.gitignore`.
- **Production secrets** live in the deploy platform's vault (Render env groups / Supabase dashboard / AWS Parameter Store). `render.yaml` declares keys only, with `sync: false` on sensitive ones.
- **Frontend env vars** (`VITE_*`) are **public** — they ship in the bundle. Use them only for public anon keys (Supabase anon), never for service-role keys.
- **Rotation plan** — when (not if) a secret is rotated, the deploy's env group is updated and the service restarts. JWKS refresh-on-miss handles auth key rotation automatically.

## Owner self-tracking prevention

Silently drop analytics events where `caller.id == target_user_id`. Owners should not inflate their own metrics. Silent drop (return 200) avoids revealing the rule to client code.

Same for events from viewers who lack access to a profile (respect visibility tiers) — silently drop, don't leak profile existence via stat counts.

## "We got burned" catalog

Each of these was added in response to a real incident or near-miss. Keep them.

1. **Self-demotion block** — admin accidentally revoked own privileges, locked out.
2. **Last-admin guard** — all admins removed simultaneously, no recovery path.
3. **`kid`-miss JWKS refresh** — auth provider rotated keys; tokens failed until TTL expired.
4. **Explicit SPA route rewrites** — unknown routes hit the backend proxy with cold latency.
5. **Catch-all `/render/*`** — unmapped username paths returned 404 from the static service.
6. **HTML reject on user-supplied text** — XSS via display name injection.
7. **404-not-403 on ownership** — UUID enumeration via 403 response codes.
8. **Silent drop of self-tracking** — owners padding their own metrics.
9. **Silent drop of events on locked profiles** — stats leakage on private profiles.
10. **10-day request_errors retention (dual-enforced)** — error table grew unbounded, DB storage bloated; single enforcement missed purges during incidents.
11. **Supabase auth delete BEFORE app DB delete** — app-DB-first would orphan auth records on partial failure.
12. **Step-up password confirm** — stolen session tokens used to exfiltrate wallets.
13. **Magic-byte check on image upload** — client-supplied content-type spoofed to upload executable content.
14. **URL regex on avatar/cover fields** — `javascript:` and `data:` URLs injected into profile pages.
15. **Fire-and-forget on the error-handler's own DB write** — a failing RequestError insert cascaded the 5xx into a 500-inside-500 loop.
16. **SSRF via user-editable avatar URL** — OG image fetcher did an unrestricted `httpx.get(user.avatar_url, follow_redirects=True)`; a user set `avatar_url` to `http://169.254.169.254/...` and the OG worker fetched cloud metadata. Fix was dual: `_is_safe_public_url` guard + narrow URL regex to internal serve path only.
17. **JWT issuer not pinned** — tokens minted by sibling Supabase projects with the same `aud=authenticated` could be replayed. Added `issuer=f"{SUPABASE_URL}/auth/v1"` to `jwt.decode`.
18. **Root uvicorn in container** — any RCE in a dependency would have handed the attacker full filesystem access. Added `USER app` (uid 1001) before CMD.
19. **Pillow decompression bomb** — default ~89M pixel cap let a 50KB crafted PNG decode into multi-GB and OOM the worker. Cap at 10M pixels at import time.
20. **Anon-key RLS bypass** — Supabase auto-exposes every public table via the anon REST API; without RLS enabled + deny-all default policy, a leaked anon key reads everything.
21. **Sitemap as enumeration surface** — listing user profile URLs in `sitemap.xml` published the full user list to any crawler. Marketing surfaces only.

## What NOT to do

- ❌ Return 403 for ownership mismatch — 404.
- ❌ Echo exception messages back to clients — generic message + correlation ID only.
- ❌ `allow_origins=["*"]` — ever, in any form.
- ❌ Trust `X-Real-IP` from clients for rate limiting.
- ❌ Accept user-supplied content-type without magic-byte verification.
- ❌ Log PII in response bodies or error messages — tracebacks are fine (stored, not returned); bodies are not.
- ❌ Hardcode bootstrap admin email in a seed migration — CLI script.
- ❌ Forget retention on any log/event/error table — size grows until it hurts.
- ❌ Ship a service-role key as a `VITE_*` env var — it will be in the bundle.
- ❌ Rely on CSP alone for XSS — also reject HTML and validate URLs at input.

## When to deviate

- **Role-based access control** (beyond `is_admin: bool`): past ~3 privilege tiers (admin / moderator / billing-admin / support), add a roles table.
- **Per-user rate limiting**: when IP-based isn't granular enough (shared NATs, mobile carrier pools). Key by user ID for authenticated requests, IP for anonymous.
- **WAF**: when you're being actively attacked at L7. Until then, slowapi + validation is fine.
- **Real MFA** (TOTP/WebAuthn): step-up password confirm is enough for most apps; upgrade for regulated industries or high-value targets.
- **Field-level encryption** (PII at rest): when your threat model includes DB-access breach. Supabase's at-rest encryption covers most cases.
