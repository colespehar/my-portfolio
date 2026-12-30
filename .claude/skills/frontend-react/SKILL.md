---
name: frontend-react
description: Apply proven React + Vite + Tailwind + TypeScript SPA defaults from prior projects — lazy-retry on stale chunks, persistent nav outside Routes, split contexts for re-render isolation, generic useDragReorder hook, token-injected API client, three-layer error catching, no state library, Vitest + RTL with vi.hoisted() mocks. Use when scaffolding or extending a React SPA so you don't re-derive these decisions.
disable-model-invocation: true
---

# Frontend (React SPA) Patterns

Reusable architecture decisions from a shipped React + Vite + Tailwind + TypeScript SPA. For visual/UX patterns (themes, animations, components), also load the `ui-design-system` skill — they pair.

## Philosophy

- **No external state library.** Context + localStorage + URL params are enough for most apps.
- **Persistent nav lives outside `<Routes>`.** One mount, no re-render on navigation, state survives transitions.
- **Split contexts by change frequency.** A rarely-changing "core" context doesn't re-render the tree when a modal opens.
- **Generic hooks for repeated primitives.** `useDragReorder<T>` beats three copies of the same drag logic.
- **Three error layers.** `window.error`, `unhandledrejection`, and `ErrorBoundary` — each catches things the others can't.
- **Lazy loading with retry.** Post-deploy chunk misses shouldn't leave users on a broken screen.
- **Tests run in seconds.** Vitest + jsdom + RTL, module-level mocks via `vi.hoisted()`.

## Directory layout

```
frontend/
├── src/
│   ├── main.tsx             # Global error handlers, ReactDOM.render, providers
│   ├── App.tsx              # Routes, persistent nav, route guards
│   ├── api.ts               # Single request() wrapper, api.<domain>.<action>
│   ├── types.ts             # All shared type definitions
│   ├── themes.ts            # Theme interface + THEMES record
│   ├── constants.ts         # BRAND, Z, platform lists
│   ├── context/             # AuthContext, ThemeContext, ToastContext
│   ├── hooks/               # Generic hooks (useDragReorder, useFocusTrap, ...)
│   ├── components/          # Shared components (Button, ShareModal, ...)
│   ├── pages/
│   │   ├── Landing.tsx      # Eagerly loaded
│   │   ├── Login.tsx        # Eagerly loaded
│   │   ├── Signup.tsx       # Eagerly loaded
│   │   ├── Profile.tsx      # Eagerly loaded (any-username route)
│   │   └── profile/         # Split profile context + sub-hooks
│   ├── lib/                 # Low-level wrappers (supabase, etc.)
│   └── test-setup.ts        # jsdom polyfills
├── vite.config.ts           # Tailwind plugin, chunk splitting, proxy
├── vitest.config.ts         # jsdom env, setupFiles
└── Dockerfile
```

Test files colocated (`Button.tsx` + `Button.test.tsx`). Profile page has its own directory because it owns split contexts and composed sub-hooks.

## Entry & providers

`main.tsx` wires global error handlers **before** React renders:

```tsx
window.addEventListener('error', (e) => {
  fetch(`${API}/api/platform/client-error`, {
    method: 'POST',
    body: JSON.stringify({ source: 'window', message: e.message, stack: e.error?.stack }),
  }).catch(() => {});
});
window.addEventListener('unhandledrejection', (e) => {
  const err = e.reason instanceof Error ? e.reason : new Error(String(e.reason));
  fetch(..., { body: JSON.stringify({ source: 'unhandled', message: err.message, stack: err.stack }) })
    .catch(() => {});
});

createRoot(root).render(
  <BrowserRouter>
    <AuthProvider>       {/* auth gates features */}
      <ThemeProvider>    {/* theme applied early, no flash */}
        <ToastProvider>  {/* toasts can fire during Suspense */}
          <App />
        </ToastProvider>
      </ThemeProvider>
    </AuthProvider>
  </BrowserRouter>,
);
```

**Provider order matters:** auth resolves first (gates everything), theme second (no FOUC), toast outermost (visible during Suspense fallbacks too).

**Fire-and-forget error reporting** — `.catch(() => {})` on every logging call. Observability must never block the user.

## Routing & code splitting

Eagerly load auth + landing + profile (highest-traffic). Lazy-load everything else with retry on stale chunks:

```tsx
function lazyRetry<T>(factory: () => Promise<T>): () => Promise<T> {
  return async () => {
    try { return await factory(); }
    catch (e) {
      if (!sessionStorage.getItem('chunk_retry')) {
        sessionStorage.setItem('chunk_retry', '1');
        window.location.reload();
      }
      throw e;
    }
  };
}

const Settings = lazy(lazyRetry(() => import('./pages/Settings')));
```

**Why retry:** after a deploy, cached `index.html` references old chunk hashes → chunks 404. One reload fetches fresh `index.html`, new hashes resolve. The `sessionStorage` flag prevents infinite reloads if it's a genuine bug.

**Suspense fallback is theme-aware** — reads cached theme ID so dark-mode users don't see a white flash:

```tsx
function SuspenseLoader() {
  const t = getTheme(getCachedThemeId());
  return <div className={`min-h-screen ${t.bg} ${t.overlay || ''}`} />;
}
```

**Route guards are HOCs:**

```tsx
function RequireAuth({ children, allowNoUsername = false }) {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return <ThemedLoader />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!allowNoUsername && user && !user.username) return <Navigate to="/welcome" replace />;
  return <>{children}</>;
}
```

`allowNoUsername` lets `/welcome` accept intermediate auth states without bouncing.

## Persistent navigation (outside Routes)

Render `PageNav`, `MobileNav`, `OwnerBottomBar` **after** `</Routes>` so they don't unmount on navigation:

```tsx
<Routes>{/* ... */}</Routes>
{navVisible && <PersistentPageNav />}
{navVisible && <PersistentMobileNav />}
{navVisible && <PersistentDesktopNav />}
```

```tsx
const NAV_EXCLUDED = new Set(['/', '/login', '/signup', '/welcome', '/reset-password', '/logos']);

function useNavVisible() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (!user?.username) return false;
  if (NAV_EXCLUDED.has(pathname) || pathname.startsWith('/embed')) return false;
  return true;
}
```

**Why:** single instance, no re-mount flicker, menu state survives route changes, no per-page nav duplication. The gating hook centralizes "where does nav show" — no more per-page conditionals.

## Global contexts

Three parallel global contexts, each with a single responsibility.

**AuthContext** — `user`, `loading`, `isAuthenticated`, `getToken()`. Injects `getToken` into the API layer via `setTokenGetter()` so `api.ts` never imports auth (breaks circular deps):

```tsx
// api.ts
let _getToken: (() => Promise<string | null>) | null = null;
export const setTokenGetter = (fn) => { _getToken = fn; };

// AuthContext.tsx
useEffect(() => { setTokenGetter(getToken); }, [getToken]);
```

**ThemeContext** — `theme` (object), `themeId`, `setThemeId()` (local, cached to sessionStorage), `changeTheme()` (persists to backend + local). Uses `document.startViewTransition()` for native crossfade (no `transition: all` — see `ui-design-system` skill).

**ToastContext** — `toasts` array, `showError/showSuccess/addToast`. Timers tracked in `useRef<Map>()` to prevent leaks when toasts auto-dismiss during unmount.

## Page-level context split (re-render isolation)

On large pages like Profile, split state into 3 contexts by change frequency:

```tsx
interface CoreContextValue {     // rarely changes
  profile, setProfile, theme, user, isOwner,
  trackWalletCopy, ..., isFavourited, toggleFavourite,
}
interface WalletsContextValue {  // changes on add/drag/delete
  wallets, handleAddWallet, handleDeleteWallet, handleTogglePin,
  dragFrom, dragTo, handleDragEnd, getDisplayWallets, getTouchHandlers,
}
interface UIContextValue {       // changes on modal open/close
  showEditSocials, openEditSocials, handleSaveSocials,
  showCoverPicker, repositioningCover, coverPosition, ...,
  showThemePicker, showShareCard,
}
```

Each context value is `useMemo`'d with an explicit dependency array. Components subscribed only to `UIContext` don't re-render when wallet state changes, and vice versa.

```tsx
const coreCtx = useMemo(() => ({ profile, setProfile, /* ... */ }), [profile, setProfile, /* deps */]);
```

**Why:** drag-reorder fires many state updates per second. Without the split, every drag frame re-renders every modal, the theme picker, the share card, etc.

## Hook composition

Compose a large page hook from focused sub-hooks:

```tsx
function useProfile() {
  const { profile, setProfile } = useProfileData();
  const wallets = useWallets(profile, setProfile);
  const socials = useSocials(profile, setProfile);
  const coverPhoto = useCoverPhoto(profile, setProfile);
  const bottomBar = useBottomBar();
  const favourites = useFavourites();
  return { profile, setProfile, ...wallets, ...socials, ...coverPhoto, ...bottomBar, ...favourites };
}
```

Each sub-hook manages one domain's state + handlers. The composite assembles them. Tests can import sub-hooks individually.

**Key generic hooks to build once, reuse everywhere:**

- `useDragReorder<T>(items, getId, onReorder)` — returns `dragFrom`, `dragTo`, `getDisplayItems()`, `getTouchHandlers(index, enabled)`, `lastDroppedId`. Handles long-press (300ms) + haptic (`navigator.vibrate(30)`) for touch, native non-passive `touchmove` listener to block page scroll during drag.
- `useFocusTrap(ref, active)` — tab-cycles within a container; wrap `Tab`/`Shift+Tab`.
- `useModalControl(active, onClose)` — sets `document.body.overflow = 'hidden'` while active, restores on cleanup; listens for Escape.
- `useThemeFromProfile()` — owner pages only: fetches the user's saved theme on mount, calls `setThemeId`. Visitors skip this.
- `useWelcome()` — orchestrates multi-phase animations (show → exit → reveal → null) for onboarding overlays.

## Typed cross-component event bus

Use a typed event-bus hook instead of scattered `window.addEventListener('app:foo', ...)` / `dispatchEvent(new CustomEvent('app:foo'))` pairs. Event names live in one union so typos surface at compile time and the full pub/sub surface is greppable from one file.

```ts
// hooks/useAppEvent.ts
export type AppEventName =
  | 'app:share'
  | 'app:favorites-changed'
  | 'app:theme-changed';

export function useAppEvent<N extends AppEventName>(
  name: N,
  handler: (detail: unknown) => void,
) {
  useEffect(() => {
    const h = (e: Event) => handler((e as CustomEvent).detail);
    window.addEventListener(name, h);
    return () => window.removeEventListener(name, h);
  }, [name, handler]);
}

export function dispatchAppEvent<N extends AppEventName>(name: N, detail?: unknown) {
  window.dispatchEvent(new CustomEvent(name, { detail }));
}
```

**When to use:** decoupled pub/sub — e.g. bottom-nav dispatches `app:share`; the profile page listens for it and opens the share modal. The emitter doesn't need to know the listener exists, and the listener doesn't need the emitter's ref.

**When not to use:** parent↔child communication (pass props). Cross-tree shared state (use context). Anything that needs ordering or history (use a proper state store). The event bus is for ephemeral "something happened" signals.

## Menus, popovers, and tooltips via Floating UI

Stop hand-rolling positioning, click-outside, focus-trap, and Escape-to-close for every menu. Use `@floating-ui/react` as the single primitive:

```tsx
import {
  useFloating, offset, flip, shift, autoUpdate,
  useHover, useClick, useDismiss, useRole, useInteractions,
  FloatingPortal, FloatingFocusManager,
} from '@floating-ui/react';

function Menu({ trigger, children }) {
  const [open, setOpen] = useState(false);
  const { refs, floatingStyles, context } = useFloating({
    open, onOpenChange: setOpen,
    placement: 'right-start',
    middleware: [offset(8), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });
  const interactions = useInteractions([
    useClick(context),
    useDismiss(context),
    useRole(context, { role: 'menu' }),
  ]);
  return (
    <>
      <button ref={refs.setReference} {...interactions.getReferenceProps()}>{trigger}</button>
      {open && (
        <FloatingPortal>
          <FloatingFocusManager context={context} modal={false}>
            <div ref={refs.setFloating} style={floatingStyles} {...interactions.getFloatingProps()}>
              <div className="animate-menu-in">{children}</div>
            </div>
          </FloatingFocusManager>
        </FloatingPortal>
      )}
    </>
  );
}
```

**Why:** `offset + flip + shift` gives you correct positioning in every viewport corner. `FloatingPortal` escapes any overflow:hidden ancestor. `FloatingFocusManager + useDismiss` replaces ~80 lines of focus-trap + click-outside + Escape plumbing.

**Gotcha — don't put entry animations on the same element as `floatingStyles`.** The `transform: translateY(...)` in your `@keyframes menu-in` overwrites Floating UI's positioning transform and the menu snaps to the portal's top-left. Keep `floatingStyles` on the outer div; move the entry animation to an inner wrapper (see the example above).

**Tooltips replace every native `title=` attribute:**

```tsx
function Tooltip({ label, children }) {
  const [open, setOpen] = useState(false);
  const { refs, floatingStyles, context } = useFloating({ open, onOpenChange: setOpen, placement: 'top' });
  const { getReferenceProps, getFloatingProps } = useInteractions([
    useHover(context, { restMs: 0 }),  // no hover delay
    useDismiss(context),
  ]);
  return (
    <>
      <span ref={refs.setReference} {...getReferenceProps()}>{children}</span>
      {open && (
        <FloatingPortal>
          <div ref={refs.setFloating} style={floatingStyles} {...getFloatingProps()}
               className="px-2 py-1 rounded bg-black text-white text-xs pointer-events-none">
            {label}
          </div>
        </FloatingPortal>
      )}
    </>
  );
}
```

**Why not `title="..."`**: browser tooltips have a ~500ms delay and no theming. `Tooltip` + `useHover({ restMs: 0 })` is instant and consistent. Grep for `title=` periodically and port new uses to `Tooltip` in the same PR.

**Layout trap — don't wrap an `absolute`-positioned trigger in `Tooltip`'s `inline-flex <span>` without pushing the `absolute` to the wrapper.** The trigger is out of flow, but the wrapper span still generates a line box in the parent's block formatting context, shoving siblings down by the line-box height. Pass the positioning class to the wrapper (`wrapperClassName="absolute -left-10 inset-y-0 my-auto"`) and keep the inner button relatively positioned.

## State management

No Redux/Zustand/Jotai. Three tiers:

1. **Global context** (Auth, Theme, Toast) — low-frequency, read-heavy.
2. **Page-level context** (Profile's 3-way split) — scoped to page + children.
3. **URL params** (`?welcome=1`, `?tab=signup`) — captures user intent survivably.
4. **localStorage** (cached theme ID) — prevents flash on load.

API responses aren't cached beyond the context. On-demand refetch (`refreshUser()`, `getProfile()`) is the cache-busting pattern. Trades a few extra requests for simplicity.

## API client

Single `request()` wrapper; everything else is a thin call:

```ts
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  if (_getToken) {
    try {
      const token = await _getToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;
    } catch { /* proceed unauthenticated */ }
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: 'Request failed' }));
    const detail = error.detail;
    const message = typeof detail === 'string'
      ? detail
      : Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : 'Request failed';
    const err = new Error(message);
    (err as ApiError).status = res.status;
    throw err;
  }
  if (res.status === 204) return null as T;
  return res.json();
}

export const api = {
  getProfile: (username: string) => request<ProfileData>(`/api/users/${username}`),
  addWallet: (data, password) => request('/api/wallets', {
    method: 'POST',
    body: JSON.stringify(data),
    headers: pwHeader(password),
  }),
  // ...
};
```

**Normalize Pydantic validation errors** (array of `{msg}` objects) into a single string.

**Fire-and-forget** for `trackEvent` and `logClientError` — `.catch(() => {})`.

**Password-gated mutations:** `pwHeader(password)` returns `{'X-Password-Confirm': password}` or `undefined`, composed into `options.headers` without conditional code.

## Error handling (three layers)

1. **`window.error`** — non-React errors (event handlers, async callbacks). Logs with `source: 'window'`.
2. **`unhandledrejection`** — promise rejections nobody caught. Logs with `source: 'unhandled'`.
3. **`ErrorBoundary`** — React render errors. Logs with `source: 'boundary'`, shows fallback UI.

All three POST to the same backend endpoint (`/api/platform/client-error`) with `.catch(() => {})`.

**Themed ErrorPage** for HTTP errors (429/500/503):

```tsx
const ERROR_CONFIG: Record<number, { emoji; title; message }> = {
  429: { emoji: '⏳', title: 'Slow down there', message: '...' },
  500: { emoji: '🔧', title: 'Something broke', message: '...' },
  503: { emoji: '😴', title: "We'll be right back", message: '...' },
};
```

**Toast for validation errors** — `showError(err.message)` at the call site, not a global modal. Errors feel inline, not alarming.

## Memoization

- **Context values are always `useMemo`'d** with explicit dependency arrays. Prevents cascading re-renders.
- **`useMemo` for expensive derived state** (filtered lists, computed styles).
- **`useCallback` for handlers passed into large lists** (drag handlers, memo'd list items).
- **Avoid `React.memo` on leaf components.** The context split + memoized context values handle re-render prevention at the tree level; wrapping leaves adds churn for little gain.

## Forms & inputs

- Controlled inputs with `useState`. No form library.
- Inline error text below fields (or toasts for submit errors).
- **16px font on mobile inputs** (`text-base sm:text-sm`) — iOS zooms inputs <16px on focus.
- Buttons disable + show loading text (`"Saving..."`) on submit to prevent double-fire.
- Accessibility baseline: `aria-label` on icon buttons, `aria-pressed` on toggles, `role="alert"` / `role="status"` on toasts, `aria-live="polite"`.

## Mobile-specific

- **16px input rule:** `input, textarea, select { font-size: 16px }` under `@media (pointer: coarse)`.
- **Safe-area insets:** `padding-bottom: max(0.5rem, env(safe-area-inset-bottom))` on fixed bottom bars.
- **Binary breakpoint:** `sm:` (640px). `hidden sm:flex` / `sm:hidden` to swap mobile vs desktop nav. Avoid `md:`/`lg:` until you have 3+ layout variants.
- **Frosted glass:** `backdrop-blur-xl backdrop-saturate-150` + `bg-black/40` (or white equivalent).
- **Touch drag:** native non-passive `touchmove` listener (React's synthetic touch events are passive; can't `preventDefault` scroll).
- **Haptic:** `navigator.vibrate(30)` on long-press drag activation.

## Drag-and-drop

Build once, reuse:

```ts
const drag = useDragReorder(
  items,
  (w) => w.id,
  (reordered) => {
    setLocalState(reordered);                             // optimistic UI
    api.reorderItems(reordered.map((w, i) => ({ id: w.id, sort_order: i })))
      .catch(() => showError('Failed to save order'));    // rollback via refetch
  },
);
```

`DropIndicator` component renders between items when `dragTo !== null`. Visual flash on `lastDroppedId` for 600ms confirms the drop landed.

**Set `draggable={false}` on every inner `<img>` / `<a>` in a drag row.** HTML5 drag bubbles — a native `dragstart` from the token logo image propagates to the row's `onDragStart`, so visitors or pinned rows leak a `dragFrom` and the drop commits a reorder the backend 403s (or, worse, mis-orders). Also gate the outer row's drag handlers on a `rowDraggable` prop so the draggable attribute itself is conditional:

```tsx
<div
  draggable={rowDraggable}
  onDragStart={rowDraggable ? handleDragStart : undefined}
  onDragEnter={rowDraggable ? handleDragEnter : undefined}
>
  <img draggable={false} className="pointer-events-none select-none" src={tokenLogo} />
  ...
</div>
```

On mobile, a native long-press on an image also pops the iOS peek/save sheet, which kills the reorder gesture — same `draggable={false}` + `pointer-events-none select-none` + `-webkit-touch-callout: none` on the `.drag-item` class handles both cases.

**Don't let `or`-coerce zero-valued positions in API responses.** `user.cover_photo_position || 50` silently replaces a legitimate `0` with `50`. Use `user.cover_photo_position ?? 50` on the frontend and `is not None` on the backend.

## Testing (Vitest + RTL)

```ts
// vitest.config.ts
export default defineConfig({
  plugins: [react()],
  test: { environment: 'jsdom', globals: true, setupFiles: './src/test-setup.ts' },
});
```

**Module-level mocks with `vi.hoisted()`:**

```ts
const { mockApi, mockShowError } = vi.hoisted(() => ({
  mockApi: { getProfile: vi.fn().mockResolvedValue({ /* ... */ }) },
  mockShowError: vi.fn(),
}));

vi.mock('../../api', () => ({ api: mockApi }));
vi.mock('../../context/ToastContext', () => ({
  useToast: () => ({ showError: mockShowError, showSuccess: vi.fn() }),
}));
```

**Fake timers** for toast/auto-dismiss tests:

```ts
beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());
// act(() => vi.advanceTimersByTime(3700));
```

**userEvent.setup()** per test — more realistic than direct `.click()`.

**jsdom polyfills in `test-setup.ts`:**
```ts
vi.mock('heic2any', () => ({ default: vi.fn() }));
class MockIntersectionObserver { observe() {} unobserve() {} disconnect() {} }
globalThis.IntersectionObserver = MockIntersectionObserver as any;
globalThis.ResizeObserver = MockIntersectionObserver as any;
```

**Prefer semantic queries** (`getByRole`, `getByLabelText`) over `getByTestId` — resilient to styling changes.

## TypeScript

- `"strict": true`, `"noUnusedLocals": false` (tolerate destructured state).
- **Central `types.ts`** — all API response shapes in one file. Single source of truth vs. the backend contract.
- **`import type`** for type-only imports — stripped at compile, makes data flow explicit.
- **Generics for reusable hooks/components:** `useDragReorder<T>`, `PillFilterGroup<T>`.
- **Interface per context** value, not inferred — TypeScript catches missing updates when you add a field.

## Build & env

**Vite chunk splitting** for large deps:

```ts
build: {
  rollupOptions: {
    output: {
      manualChunks: {
        'react-vendor': ['react', 'react-dom', 'react-router-dom'],
        'supabase': ['@supabase/supabase-js'],
        'qr': ['qrcode.react'],
        'avatar-editor': ['react-avatar-editor'],
      },
    },
  },
},
```

**Tailwind v4** via Vite plugin (`@tailwindcss/vite`) — faster than PostCSS config.

**Dev proxy** to backend container (avoids CORS in dev):
```ts
server: { proxy: { '/api': 'http://backend:8000' } }
```

**Env vars:** `VITE_*` prefix, read once at module load, reassigned to `const`. Examples: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL`. These are baked into the bundle — never put secrets here.

**Build command:** `tsc -b && vite build` — TS check first, then bundle. Catches type errors before shipping.

**No service worker / PWA.** Simpler deploys; `lazyRetry` handles stale chunks.

## What NOT to do

- ❌ Redux/Zustand/Jotai for modest state — context is enough.
- ❌ Render nav inside `<Routes>` — it'll remount on every navigation.
- ❌ One giant context for a page — split by change frequency.
- ❌ Lazy-load Landing/Login/Signup/Profile — they're the highest-traffic entry points.
- ❌ `React.memo` on leaf components as a default — memoize context values instead.
- ❌ Import auth from api.ts (circular dep) — use the `setTokenGetter` injection pattern.
- ❌ Form libraries for <5-field forms — `useState` + inline errors is fine.
- ❌ Global error modals — use toasts for transient errors.

## When to deviate

- **React Query / SWR**: when you have dozens of API endpoints with caching/invalidation needs (profile aggregation feeds, real-time dashboards). Below that, refetch-on-demand is simpler.
- **Zustand / Jotai**: when context re-renders become a measurable bottleneck even after splitting.
- **Storybook**: once the component library has 20+ shared components and designers/PMs need a browsable catalog.
- **Form library (React Hook Form)**: once a form has >10 fields, nested sections, or complex cross-field validation.
- **Service worker / PWA**: when offline support is a genuine product requirement.
