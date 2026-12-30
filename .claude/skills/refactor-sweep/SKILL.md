---
name: refactor-sweep
description: Run a multi-domain refactoring sweep across a feature area or whole codebase — dead-code removal, collapsing over-abstractions, verbose-comment trimming, extracting shared components, tightening types, aligning UX copy, shoring up security, all backed by tests. Use when the user asks for "quick wins", a "polish pass", "cleanup sweep", or a cross-cutting cleanup touching UI/Backend/FE/Security/QA/Product at once. Execute on Opus-model agents with a staff-lead review gate.
disable-model-invocation: true
---

# Refactor Sweep

## Execution model (binding)

- **Sweep work runs on Opus-model agents** — dispatch each pass to an engineer
  agent with `model: opus` (sweeps are judgment-heavy: what's dead vs. dormant,
  which abstraction earns its keep — don't economize here).
- **A staff-lead (or equivalent senior-reviewer) agent audits every sweep PR
  before merge.** Staff-lead reviews, never executes — it has no write tools by
  design. The engineer sweeps; the reviewer gates.
- Every sweep PR is **zero-behavior-change**: full test suites green before and
  after, no test deleted to make a diff pass.

A repeatable workflow for cross-cutting refactors — the pattern that shipped PageNav, Button, ShareModal, DropIndicator, useDragReorder, split Profile contexts, avatar upload unification, and the UX quick-wins bundle in WalletTree.

The goal: turn a pile of small, loosely-related asks (cofounder feedback, UX polish, tech-debt nits) into **one focused PR per theme** with tests, no scope creep, and no regressions.

---

## When to use this

- User hands you a list of ≥5 small asks and says "do the quick wins"
- You notice the same JSX/logic copy-pasted across 3+ files
- A feature touches multiple domains (DB + API + FE + tests) and the user wants it all in one go
- Post-feedback cleanup after a launch or demo

**Do not use** for a single focused bug fix or a one-file change — the ceremony isn't worth it.

---

## The seven passes

Run these in order. Each pass is a **separate commit** (or a separate PR if the diff is large). Never interleave — finishing one pass before starting the next is what keeps the sweep tractable.

### 1. Triage & bucket

Before touching code:

- Read the full list of asks into a single place (PLAN.md, a scratch file, or a TaskCreate list).
- Group by **theme**, not by file. Themes that have worked: `shared-components`, `copy-and-labels`, `menu-ux`, `form-validation`, `auth-hardening`, `analytics-events`, `a11y`.
- For each item, tag it: **Quick win** (<15 min, no design decision), **Needs design** (ask user), **Blocked** (depends on backend/infra).
- Surface any ambiguous items to the user in one batch — don't drip-feed questions.

Output of this pass: an updated PLAN.md section with checkboxes, ordered by theme.

### 1b. Dead code, de-abstraction & comment diet

The pure-deletion pass — run it before extraction so you don't polish code
that's about to die.

- **Dead code:** unused exports/components/tokens/helpers, unreferenced files,
  orphaned tests. Find mechanically (`grep` for import sites, tsc unused
  checks, coverage of never-imported modules), then verify each kill — dormant
  ≠ dead (a feature shipped-but-not-yet-wired is dormant; keep it, note it).
- **Over-abstractions:** collapse indirection with a single caller; inline
  one-use helpers where the inline version reads clearer. The bar: an
  abstraction earns its keep at the third caller, same as extraction.
- **Verbose comments:** apply the concise-comments rule — keep why-comments
  and non-obvious invariants (correctness rationale earns its lines), cut
  restatement of what code plainly does and inline spec paraphrase (a
  `see spec §X` pointer suffices). Module docstrings: a few lines max.

### 2. Extract shared primitives (FE)

Look for duplication. If you see the same pattern in 2 places, note it. If you see it in 3+, extract it **this pass, not later**.

Canonical extractions from WalletTree:
- `Button.tsx` — 4 variants × themed accent, replaces ~40 inline button JSX blobs
- `PageNav.tsx` — top nav with `variant`/`fixed`/`rightSlot` props, replaces per-page nav copies
- `ShareModal.tsx` — full share UI, accepts `ProfileData`, replaces ShareCardModal + Favourites share
- `DropIndicator.tsx` — accent-colored drag line, shared by WalletList and Favourites
- `useDragReorder<T>` — generic drag hook, shared by wallets and favourites
- `LineChart.tsx` / `CountUp.tsx` — shared by Analytics and Admin

Rules for extraction:
- **Props over conditionals.** Pass behavior in (`rightSlot={null}`), don't branch on route inside the component.
- **Keep the API small.** If a prop is only used by one caller, inline it there instead.
- **Co-locate with the first caller's folder** if only 2 callers; promote to `components/` once there's a third.
- **Delete the old copies in the same commit.** Never leave "new shared + old inline" both live.

### 3. Split over-stuffed contexts (FE state)

When a single React context causes re-renders in unrelated subtrees, split it. The WalletTree profile went from 1 context → 3:
- `CoreContext` — profile data, theme, auth, tracking, favourites
- `WalletsContext` — wallet CRUD, drag state
- `UIContext` — modals, editing flags, bottom bar, feedback popup

Pattern:
1. Identify which consumers re-render unnecessarily (React DevTools Profiler or just grep `useXContext()`).
2. Draw the minimum cut — which state is only read by which subtree.
3. Split into N providers, each with its own `useMemo`-wrapped value.
4. Wrap leaf consumers in `React.memo` where re-renders still leak.

### 4. Copy & UX alignment (Product)

The boring-but-high-ROI pass. Walk through every user-visible string and icon in the touched area.

- **Consistency:** `Log in` not `Login`/`Sign in`/`Sign In`. Pick one and grep for the rest.
- **Verbs over nouns on buttons:** `Save theme` beats `Theme`.
- **Icons match semantics:** favourites are stars (yellow `#f5b301`), likes are hearts, deletes are trash. Don't mix.
- **Drop redundant qualifiers:** menu item inside a wallet card says `Edit`, not `Edit wallet` — the context is obvious.
- **Destinations match labels:** a logo labeled "Go to landing page" must actually go to `/`, not the user's profile.

Grep techniques that catch these:
- `grep -rn 'heart\|#ef4444\|M20.84' frontend/src` — find stale icons
- `grep -rn '"Log in\|"Login\|"Sign in' frontend/src` — find copy drift
- `grep -rn 'aria-label=' frontend/src/components` — audit a11y labels

### 5. Security & authorization (Backend)

For every touched endpoint, verify:

- **Auth dependency present.** `get_current_user` (required) or `get_optional_user` (explicit opt-in). Nothing unauthenticated unless it's intentionally public (analytics track, OG previews).
- **Ownership check on mutations.** Use the `get_owned(db, resource_id, user_id)` dual-key pattern — returns 404 (not 403) on non-owners so you don't leak existence.
- **Input validation at the boundary.** Pydantic models with `max_length`, enum types for fixed choices (event_type, theme_id, chain).
- **Rate limiting on public endpoints.** slowapi decorator, don't rely on frontend debouncing.
- **Transactions wrap commits.** `try / db.commit() / except / db.rollback()` — every service function.
- **CORS pinned to `FRONTEND_URL`**, not `*`.
- **Security headers middleware** still in the chain (CSP, X-Frame-Options, Referrer-Policy).
- **Secrets never logged.** grep the touched files for `logger.*token`, `logger.*password`, `print(`.

If the sweep adds a new endpoint, run the full checklist explicitly — don't assume inheritance from neighbors.

### 6. Tests (QA)

Non-negotiable: **every behavior change needs a test update in the same commit.**

- **Copy change?** Update the test that asserts on the old string. `sed -i '' 's/Edit wallet/Edit/g'` on the test directory is faster than clicking through failures.
- **Icon swap?** Update the CSS selector — `path[d*="20.84"]` → `polygon[points*="12 2 15.09 8.26"]`.
- **New shared component?** Unit test it standalone (`PageNav.test.tsx`), and keep the integration tests on the pages that use it.
- **New endpoint?** pytest with auth fixture, covering 200 happy path, 401 unauth, 404 not-owner, 422 bad input.
- **Drag/drop or animation?** Fake timers (`vi.useFakeTimers()`), advance past the `setTimeout(1000)` minimum, then assert.

Commands:
```bash
docker compose run --rm --no-deps -e DATABASE_URL=sqlite:// backend python -m pytest tests/ -v
docker compose run --rm --no-deps frontend npm test
docker compose run --rm --no-deps frontend npm run build
```

All three must pass before commit.

### 7. PR hygiene (Workflow)

Per the memory rule: **never push to main directly.** Always branch + PR, even for a typo fix.

- Branch name: `feature/ux-quick-wins`, `refactor/split-profile-context`, `fix/menu-overflow`. Match the sweep theme.
- **One theme per PR.** If the sweep produced 3 themes, open 3 PRs stacked or sequential.
- PR title under 70 chars. Body has `## Summary` bullets + `## Test plan` checklist.
- Co-author line for the current model (e.g. `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`).
- Update PLAN.md checkboxes in the same PR that ships the feature, with the PR number.

---

## Anti-patterns to avoid

- **Scope creep.** "While I'm in here I'll also..." — no. Add it to PLAN.md and do it next sweep.
- **Refactors without tests.** A rename that breaks 12 tests means 12 opportunities to catch the next regression — fix them, don't delete them.
- **Speculative abstractions.** Don't extract a shared component for 2 callers "in case we need it later." Wait for the third.
- **Mixing passes.** A commit that renames `heart` → `star`, extracts `<StarButton>`, and adds a new endpoint is three reverts waiting to happen. Split them.
- **"Backwards-compatible" shims.** Delete the old code in the same commit as the new code. If something breaks, fix it now, not with a fallback.
- **Silent destructive ops.** No `git reset --hard`, no force-push to shared branches, no `rm -rf` on unfamiliar state without asking.

---

## Quick checklist (paste into a TaskCreate list)

- [ ] 0. Dispatch on Opus-model agents; staff-lead review gate on every PR
- [ ] 1. Triage: read all asks, bucket by theme, surface ambiguities
- [ ] 1b. Dead code + de-abstraction + comment diet (pure deletions, zero behavior change)
- [ ] 2. FE: extract shared primitives where duplication ≥3
- [ ] 3. FE: split over-stuffed contexts if re-renders leak
- [ ] 4. Product: sweep copy, icons, labels, aria
- [ ] 5. Backend: auth, ownership, validation, rate limit, CORS, headers
- [ ] 6. QA: update tests in same commit, run backend + frontend + build
- [ ] 7. PR: one theme per branch, PLAN.md updated, co-author line
