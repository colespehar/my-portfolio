---
name: ui-design-system
description: "Apply proven UI/UX defaults from prior projects — BRAND vs theme split for marketing vs themed pages, View Transitions API (not `transition: all`), z-index scale, 16px mobile input rule, safe-area insets, shared component roster (Button, FloatingLabelInput, ShareModal, etc.), animation timing bands, focus trap in modals, GPU-friendly opacity+transform animations. Use when designing the visual/UX layer of a new web app."
disable-model-invocation: true
---

# UI / Design System Patterns

Reusable visual, interaction, and consistency decisions from a shipped product. Pair with the `frontend-react` skill for the framework architecture.

## Philosophy

- **Opinions, not options.** Pick 6–8 themes and ship them. Don't build a theme customizer until a real user asks.
- **BRAND for marketing, themes for app.** Auth/landing/onboarding pages use fixed BRAND colors — consistent trust signals. Themed pages reflect the user's preference.
- **Animations earn their cost.** GPU-accelerated (opacity + transform). No `transition: all`. Native View Transitions for cross-fade.
- **Mobile-first, binary breakpoint.** `sm:` is the line. Design for 16px inputs, safe-area insets, frosted-glass bottom nav from day one.
- **Shared primitives live in `components/`; domain UI composes them.** Button, FloatingLabelInput, ModalBackdrop — one source of truth, many callsites.
- **Focus, contrast, and keyboard nav are table stakes.** Every modal traps focus. Every icon button has `aria-label`.

## Theme architecture

Single TypeScript record; extending is adding a key:

```ts
export type ThemeCategory = 'light' | 'dark' | 'light-complex' | 'dark-complex';

export interface Theme {
  id: string; name: string; icon: string;
  category: ThemeCategory;
  bg: string; cardBg: string; cardBorder: string;
  pageBgHex: string;          // hex equivalent of `bg` for inline-style use (box-shadow rings etc.)
  text: string; textSecondary: string; textMuted: string;
  accent: string;
  pillBg: string; inputBg: string; inputBorder: string; inputBorderFocus: string;
  menuBg: string; menuBorder: string; menuHover: string;
  logoText: string;
  qrBg: string; qrFg: string;
  // Optional extended fields
  overlay?: string;
  fontFamily?: string;
  fontScale?: number;
  imageRendering?: string;
  borderRadius?: string;
  bodyClass?: string;
  // Complex-theme stamp fields (only set when category ends in '-complex')
  surfaceHex?: string;
  stampBorder?: string;
  stampShadow?: string;
}

export const THEMES: Record<string, Theme> = {
  light: { /* ... */ },
  dark: { /* ... */ },
  'starry-night': { /* ... */ },
  // ...
};
```

**Ship ~6–8 themes.** One light, one dark, a few "characters" (retro, arctic, sakura). Extended fields (`fontFamily`, `bodyClass`) let a theme go beyond color swaps — e.g., a retro 16-bit theme sets `fontFamily` to a mono font and `bodyClass` to a class that adds CRT scanlines.

**Apply via a helper:**

```ts
export function themeRootProps(theme: Theme) {
  return {
    className: `${theme.bg} ${theme.text} ${theme.overlay || ''} ${theme.bodyClass || ''}`,
    style: { ...(theme.fontFamily ? { fontFamily: theme.fontFamily } : {}) },
  };
}
```

Every themed page's root `<div>` spreads these. No per-page theming logic.

**State:** `setThemeId` (local, cached to sessionStorage) vs `changeTheme` (persists to backend). Owner-only pages (Settings/Analytics/Admin) call `useThemeFromProfile()` to fetch the saved theme on mount.

**`pageBgHex` per theme** — a hex equivalent of the Tailwind `bg` class. Inline styles (4px avatar ring that matches the page bg, dynamic box-shadow on hover) can't read Tailwind class colors at runtime, so carry the hex on the theme record itself. Every theme sets it; adding a new theme means supplying both the Tailwind class and the hex.

## Complex-theme abstraction (going beyond color swaps)

Some themes need more than a palette — a retro theme with a border + drop-shadow "stamp" on every interactive surface, a neon theme with a glow ring, a terminal theme with CRT scanlines. Don't branch per-component (`if (themeId === 'retro')`) — that doesn't scale. Use a `ThemeCategory` instead:

```css
/* index.css */
body.theme-complex {
  --stamp-border: 2px solid var(--stamp-border-color);
  --stamp-shadow: 4px 4px 0 var(--stamp-shadow-color);
}
body.theme-complex .card,
body.theme-complex .pill,
body.theme-complex .stat-tile {
  border: var(--stamp-border);
  box-shadow: var(--stamp-shadow);
}
body.theme-complex .stamp-off { border: none; box-shadow: none; }
/* escape hatch for elements that shouldn't take the stamp (listbox rows, etc.) */
body.theme-complex [role="listbox"] *,
body.theme-complex .stamp-off { border: none; box-shadow: none; }
```

`ThemeContext` mirrors the current theme's category onto `<body>` (`theme-complex` when `category` ends in `-complex`). Portaled modals + menus inherit automatically. `stamp-off` is the escape hatch; `stamp-on` is the explicit opt-in for surfaces that live outside `.card`/`.pill`/etc.

Adding a new complex theme: set `category`, `surfaceHex`, `bodyClass`, and the two CSS vars (via a `<style>` tag injected by `ThemeContext`). No per-component tweaks.

## Icon color policy (pure black / pure white)

Default icon color is **pure black on light, pure white on dark** — not `theme.textSecondary` (muted gray) and not `theme.accent` (drowns the glyph). Single helper:

```ts
// themes.ts
export function iconColorClass(theme: Theme) {
  return isThemeDark(theme) ? 'text-white' : 'text-black';
}
export function isThemeDark(t: Theme) {
  return t.category === 'dark' || t.category === 'dark-complex';
}
```

Every icon-only button uses `iconColorClass(theme)`. Greppable: periodically `grep -rn 'theme.textSecondary' frontend/src/components` to catch regressions. The policy is strict because "muted icons" always read as "disabled" to users.

## Contrast-aware text on dynamic backgrounds

When the background is a runtime color (user's accent behind a primary button, a swatch with a checkmark over it), pick the foreground with YIQ:

```ts
export function contrastOnHex(hex: string): '#000' | '#fff' {
  const m = hex.replace('#', '');
  const r = parseInt(m.slice(0, 2), 16);
  const g = parseInt(m.slice(2, 4), 16);
  const b = parseInt(m.slice(4, 6), 16);
  // YIQ: https://en.wikipedia.org/wiki/YIQ
  return (r * 299 + g * 587 + b * 114) / 1000 >= 128 ? '#000' : '#fff';
}
```

Use it anywhere the fg sits on a user-chosen accent: primary `Button`, copy-pill checkmark, selected theme-swatch ring. Never hardcode `color: '#000'` on a button whose bg is `theme.accent` — if the accent is a deep navy the text disappears.

## Theme switch animation

Use the **View Transitions API** for crossfade. No `transition: all`:

```ts
function applyWithCrossfade(update: () => void) {
  const doc = document as any;
  if (typeof doc.startViewTransition === 'function') {
    doc.startViewTransition(update);
  } else {
    update();
  }
}
```

```css
::view-transition-old(root),
::view-transition-new(root) {
  animation-duration: 260ms;
  animation-timing-function: ease;
}
```

**Why not `transition: all`?** It fights layout recalculations — theme switches flicker as padding/border tokens re-compute mid-transition. View Transitions snapshot the old tree and cross-fade to the new one at the document level. Unsupported browsers degrade cleanly (no animation).

## Brand vs theme

`constants.ts` defines BRAND for non-themed pages:

```ts
export const BRAND = {
  accent: '#00d4aa', accentHover: '#00e8bb', accentMuted: '#00b892',
  accentSecondary: '#00a3ff',
  bg: '#000000', surface: '#111111', surfaceAlt: '#1a1a1a',
  border: '#333333', borderSubtle: '#2a2a2a',
  text: '#ffffff', textSecondary: '#888888', textMuted: '#666666',
  textFaint: '#555555', error: '#f87171',
} as const;
```

**Non-themed pages:** Landing, Welcome, Login, Signup, Setup, Reset Password, 404, Logos, HelpCenter. Consistent brand during auth/onboarding builds trust.

**Themed pages:** everything behind auth once the user has a profile. Reflects their preference.

**Use inline `style`, not dynamic Tailwind,** for BRAND/theme colors:

```tsx
<button style={{ backgroundColor: BRAND.accent, color: '#000' }}>Continue</button>
```

**Why:** Tailwind only generates classes it can statically parse. `bg-[${BRAND.accent}]` at runtime won't extract — the class never exists in the CSS bundle. Inline `style` is necessary for runtime-computed colors.

**Opacity compositing via hex concatenation:**

```tsx
<div style={{ borderColor: theme.accent + '40', backgroundColor: theme.accent + '15' }}>
```

No CSS variables or SCSS functions — every tint is visible in JSX. Verbose, but explicit.

## Z-index scale

Define the scale once, use it everywhere:

```ts
export const Z = {
  backdrop: 9998,
  menu: 9999,
} as const;
```

Layer bands:
- `z-10` — in-flow overlays (drop indicators, pinned-wallet glow).
- `z-20` — card-level menus, stacking contexts.
- `z-30` — fixed nav (PageNav, MobileNav, OwnerBottomBar).
- `Z.backdrop` (9998) — modal dimmers.
- `Z.menu` (9999) — modal content, dropdowns, focus traps.

**Why a scale:** any new modal or popover inherits correct layering without guesswork. Prevents z-fighting when components mount in different orders.

## Typography

- Default to **system font stack** (no @import). Zero font-loading cost, respects user preferences.
- Per-theme `fontFamily` override (serif for a retro theme, monospace for a CRT theme).
- **Mobile-first scaling:** inputs use `text-base sm:text-sm` (16px mobile, 14px desktop) — the 16px rule prevents iOS zoom on focus.
- Labels on floating-label inputs use the same responsive scale.

## Color & accent pattern

**Button has 4 variants + accent prop:**

```ts
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps {
  variant?: Variant;
  accent?: string;       // primary/ghost use this; hex color
  borderColor?: string;  // secondary uses this
  loading?: boolean;     // disables + swaps text to "Saving..."
}
```

- `primary`: bg = accent, text-black. Main CTAs.
- `secondary`: bordered, themed text. Cancel/back.
- `ghost`: dashed border, accent-tinted hover. "Add" buttons.
- `danger`: red bg, white text. Destructive.

**Theme-aware components** accept `theme: Theme` and compose tints inline (`theme.accent + '40'`).

## Spacing & layout

**Horizontal padding alignment:** nav bars (PageNav, MobileNav, OwnerBottomBar) all use `px-5`. Icons in each line up vertically — the W logo, the home icon, the analytics pill. Breaking this alignment requires updating all three at once.

**Safe-area insets on every fixed bottom bar:**

```tsx
<nav style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }} />
```

iPhone home indicator is respected without guessing the inset.

**Responsive:** single breakpoint, `sm:` (640px). Under it = mobile, over = desktop. Avoid `md:`/`lg:`/`xl:` until you have ≥3 layout variants in the same component.

## Shared component roster

Build these once, use them in every feature. Names are suggestions — what matters is that the primitive exists:

| Component | What it encapsulates |
|-----------|----------------------|
| `Button` | 4 variants + accent; loading state; focus ring; ref forwarding; uses `contrastOnHex(accent)` for primary fg. Every form CTA. |
| `FloatingLabelInput` | Label animates to corner on focus/fill; single-field input primitive; `as: 'input' \| 'textarea'`; themed palette or `AUTH_PALETTE` for brand pages. |
| `ModalBackdrop` | Fixed inset-0; backdrop-blur; click-outside-to-close (excludes content click); ARIA `role="dialog"`; tracks `window.visualViewport` so modals stay centered above the iOS keyboard. All modals wrap this. |
| `Tooltip` | `@floating-ui/react` + `useHover({ restMs: 0 })`; portaled; themed. Replaces every native `title=`. Accepts `wrapperClassName` so `absolute` positioning moves to the wrapper (see gotcha below). |
| `AccentPillButton` | 40px accent-tinted pill (border `accent+40`, bg `accent+10`); `rect` + `circle` variants. Single source of truth for action-row pills. |
| `DropIndicator` | Accent-colored horizontal line with end-cap circles. Shown between items during drag. |
| `ShareModal` | Card preview + social targets + copy-link + embed code. One implementation, used from multiple pages via custom event. |
| `ReportModal` | Focus-trapped, themed moderation form. Reason radios + optional details textarea + character counter. |
| `AvatarCropModal` | 512×512 circular crop; drag-to-pan; scroll-to-zoom; exports JPEG at 0.92. Used after every avatar upload. |
| `OverflowMenu` | More-menu (Admin, Settings, Help, Feedback, Log out) with `renderTrigger` slot. Focus trap + escape-to-close. |
| `PageNav` | Top nav; `variant: light \| dark`, `fixed`, `rightSlot`, `accent`. Rendered persistently for logged-in users. |
| `MobileNav` | 5-tab bottom bar; frosted glass; safe-area; `sm:hidden`. |
| `OwnerBottomBar` | Desktop pill bar; `hidden sm:flex`; cascade fade-in. |
| `LineChart` | Multi-series SVG chart with tooltip + legend. Analytics + admin. |
| `CountUp` | Animated number (ease-out-cubic, 600ms). Stat tiles. |
| `Loader` | Ring + centered W logo; `size?` auto-scales stroke. Suspense fallback. |
| `ErrorBoundary` | Catches render errors, logs to backend, fallback card. |
| `Skeleton` | Shimmer placeholder (`circle?` for avatars). |
| `Avatar` | Image OR gradient-initial fallback; hashed gradient for consistency; synchronous cache check to skip shimmer for pre-loaded. |
| `admin/StatTile` | Colored dot + label + CountUp value. Admin dashboard tiles. |
| `admin/PillFilterGroup<T>` | Generic segmented control. Time range, status filter, etc. |
| `admin/EmptyState` | Icon + message card for empty lists. |
| `admin/InlineDeletePopover` | Cancel/Confirm confirmation above a trigger. |

**Rule of three:** the third time you copy a pattern, extract it to `components/`. Before that, inline it.

## Animation inventory

Custom keyframes in `index.css`. Timing bands:

| Band | Duration | Use |
|------|----------|-----|
| Instant | 150–200ms | Menu open, toast entrance, modal backdrop |
| Snappy | 250–350ms | Modal content, drawer, slide-in/out, tab swap |
| Deliberate | 500–700ms | Wallet flash, avatar burst, welcome beat |
| Continuous | 1.5–2.5s | Shimmer loop, progress bar, pinned glow |

**Key keyframes to implement:**

- `fade-in` (opacity + 8px Y-translate) — general reveal
- `wallet-rise` / `landing-fade-up` (opacity + 24–28px Y-translate) — content entrance with hierarchy
- `modal-backdrop-in` (opacity, 0.2s) + `modal-content-in` (scale 0.95→1, 10px Y, 0.25s) — modal dialog
- `scale-pop` (scale 0.7→1.15→1, 0.3s) — checkmark confirmation
- `shimmer` (background-position sweep, 1.55s loop) — skeleton loading
- `shake` (±6→±2 oscillation, 0.5s) — invalid input feedback
- `pinned-glow` (box-shadow pulse, 1.6s) — pinned-item highlight
- `slide-in-up` / `slide-out-down` (opacity + Y-translate, 0.3s) — toast
- `menu-in` (opacity + scale + Y, 0.15s) — dropdown entrance
- `nav-slide-up` (100% Y-translate, 0.35s ease-out cubic-bezier) — mobile nav first-mount

**Easing defaults:** `cubic-bezier(0.16, 1, 0.3, 1)` for entrances (snap at the end), `ease-out` for fades, `ease-in-out` for continuous loops.

**Never animate** `width`/`height`/`top`/`left` — they force layout. Always `opacity` + `transform`. Anything else is a 60fps regression waiting to happen.

## Navigation patterns

Three persistent nav components (rendered outside `<Routes>` — see `frontend-react` skill):

- **PageNav** (top, fixed): logo + right-slot. Visitor sees Sign up / Log in. Logged-in user: handled by persistent PageNav, `rightSlot={null}`.
- **MobileNav** (`sm:hidden`): 5 tabs (Home, Analytics, Favourites, Settings, More). Frosted glass (`backdrop-blur-xl backdrop-saturate-150`). Safe-area inset. The More tab renders `OverflowMenu` via a `renderTrigger` prop.
- **OwnerBottomBar** (`hidden sm:flex`): desktop pill bar — OverflowMenu + Analytics pill + FavouritesPreview + Share/Home. Cascade fade-in (`animationDelay: ${i * 60}ms`).

Visitor vs owner: visitor gets a read-only nav (Login/Signup or 3-dot with Share/Report). Owner gets the full set.

Share modal is summoned via a custom event (`wallettree:share`) dispatched by the bar and listened for by the page — decouples nav from page state.

## Modal patterns

**Wrap everything in `ModalBackdrop`:**

```tsx
<ModalBackdrop onClose={onClose} ariaLabel="Edit socials">
  <div className={`modal-content ... ${theme.menuBg} ${theme.menuBorder}`}>
    {/* content */}
  </div>
</ModalBackdrop>
```

Baseline behaviors every modal gets for free:
- `role="dialog"`, `aria-modal="true"`, `aria-label`.
- Click on backdrop closes; click on content doesn't.
- `document.body.overflow = 'hidden'` while open (via `useModalControl`).
- Escape closes.
- Focus trap (`useFocusTrap`) — Tab cycles, first focusable auto-focused.
- Entrance animation (`modal-backdrop-in` + `modal-content-in`).
- **iOS keyboard awareness** — tracks `window.visualViewport`; when the keyboard opens (viewport height drops by >80px), shrinks the fullscreen flex container to the visible area so the modal stays centered above the keyboard instead of being clipped from below. One-time fix at the `ModalBackdrop` layer covers every modal for free.

All modals are centered with `max-w-sm` (or larger for crop/share). No fullscreen mode — edge padding (`px-4`) handles small screens.

## Avatar & image patterns

**Upload UX:**
1. Camera badge overlaid bottom-right of avatar.
2. Click → file picker.
3. Picked file → `AvatarCropModal` (circular viewport, drag-to-pan, scroll-to-zoom, range slider).
4. Modal exports 512×512 JPEG at 0.92 quality via `editorRef.getImageScaledToCanvas().toBlob('image/jpeg', 0.92)`.
5. Upload blob to backend (see `backend-fastapi` for Pillow normalization pipeline).

**Hover X to remove** — only visible for `/api/avatars/` URLs (owned by user). External URLs (e.g., Gravatar) hide the X.

**Avatar component:**
- Checks browser cache synchronously on mount (`new Image()`) to skip shimmer for pre-loaded.
- Gradient fallback when no `src` — hash the name to HSL for consistent per-user color.
- Lazy load with Skeleton overlay + `onLoad`/`onError`.

## Cover photo reposition

`cover_photo_position` is 0–100%. Applied via `objectPosition: center {position}%`.

Owner drags vertically to adjust:

```ts
const handlePointerMove = (e) => {
  const deltaY = e.clientY - dragStartY.current;
  const deltaPct = (deltaY / containerRef.current.offsetHeight) * 100;
  setCoverPosition(clamp(dragStartPos.current + deltaPct, 0, 100));
};
```

`setPointerCapture` keeps drag working if the mouse leaves the element. Floating Save/Cancel bar appears while repositioning — no implicit save on click-away.

## Drag-and-drop UX

- Visual grip icon (6-dot) on rows that support drag; whole row is draggable.
- Long-press 300ms on touch (haptic `navigator.vibrate(30)`) to avoid accidental drags while scrolling.
- `DropIndicator` between rows when `dragTo !== null`.
- Native non-passive `touchmove` listener while dragging (blocks page scroll).
- `.drag-item` CSS class disables text selection, iOS callout menu, tap highlight:
  ```css
  .drag-item { user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }
  ```
- Optimistic UI: commit the reorder to local state immediately; API failure shows an error toast (and you can choose to refetch to revert).
- 600ms flash on `lastDroppedId` confirms the drop visually.

No keyboard drag — intentional simplicity tradeoff. Add if accessibility audit requires.

## Empty / loading / error states

- **`EmptyState`**: themed card, centered icon (50% opacity), message. Used everywhere a list can be empty.
- **`Skeleton`** with shimmer sweep — applied to Avatar, LineChart rows, WalletCard list while data loads.
- **`ErrorBoundary`** catches render errors; backend-logged. Fallback: "Something went wrong" card with Reload.
- **Themed `ErrorPage`** for 429/500/503 — emoji + title + message per status code, accent matches theme.
- **404** and other brand pages use BRAND colors (unthemed).

## Mobile-first rules

- **16px input rule:** `@media (pointer: coarse) { input, textarea, select { font-size: 16px; } }`. Prevents iOS zoom on focus.
- **Safe-area insets** on every fixed bottom element: `max(0.5rem, env(safe-area-inset-bottom))`.
- **Frosted glass** for mobile nav: `backdrop-blur-xl backdrop-saturate-150` + semi-transparent bg (theme-aware).
- **Binary breakpoint:** `sm:` is the only line. Design in mobile first, unlock features at `sm:`.
- **Touch drag:** native `touchmove` listener (non-passive); long-press activation; haptic feedback.

## Accessibility

- **Focus rings preserved** on all interactive elements: `focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-current`. `ring-current` inherits text color, respects theme.
- **Focus trap** in every modal (`useFocusTrap`).
- **ARIA**: `role="dialog"` + `aria-modal` + `aria-label` on modals. `role="menu"` + `aria-haspopup` + `aria-expanded` on menus. `role="alert"`/`role="status"` + `aria-live="polite"` on toasts. `aria-label` on every icon-only button.
- **Keyboard**: Escape closes modals and menus. Tab cycles. No custom shortcuts beyond browser defaults.
- **Contrast**: designed so text passes WCAG AA against every themed bg. Error red (`#f87171`) tested on dark and light.

## Toast patterns

- **Position:** fixed bottom-center, `translate(-50%)`, `z-50`, vertical stack (`gap-2`).
- **Types:** `error` (red), `success` (green).
- **Lifecycle:** 3.5s default. At `duration - 300ms`, mark `exiting: true` (triggers `slide-out-down`). After 300ms, remove from state.
- **Animation:** `slide-in-up` on entrance, `slide-out-down` on exit.
- **When used:** form errors ("Failed to save"), success ("Profile updated"), copy feedback ("Copied!" 2s override), report acknowledgment.
- **Not used for:** blocking errors (use an ErrorPage), validation (use inline text), confirmations (use modal).

## What NOT to do

- ❌ `transition: all` — flickers during theme switches; fighting layout.
- ❌ Dynamic Tailwind (`bg-[${color}]` with a runtime value) — Tailwind can't extract it.
- ❌ Hardcoded `z-50`/`z-[9999]` scattered around — use the Z scale.
- ❌ Hardcoded hex colors inline (`color: '#888'`, `bg-[#f5b301]`) — pull from `theme` / `BRAND` / `TOKEN_COLORS`. If the color is truly one-off, name it on `BRAND` first, then reference.
- ❌ `theme.textSecondary` or `theme.accent` for default icon color — use `iconColorClass(theme)` (pure black on light, pure white on dark). Muted icons read as "disabled."
- ❌ `color: '#000'` hardcoded on a primary button whose bg is a dynamic accent — use `contrastOnHex(theme.accent)`.
- ❌ Native `title="..."` for hover hints — ~500ms browser delay, no theming. Use `Tooltip`.
- ❌ Wrapping an `absolute`-positioned trigger inside `Tooltip`'s `inline-flex <span>` without moving the positioning to the wrapper — the wrapper's line box shoves siblings down.
- ❌ `transform: translateY(...)` keyframe on the same element as Floating UI's `floatingStyles` — clobbers positioning; put the animation on an inner wrapper.
- ❌ Animate width/height/top/left — 60fps regression. Use opacity + transform.
- ❌ Fullscreen mobile modals by default — unless they genuinely need it (crop, share).
- ❌ Global error modals for transient errors — use toasts.
- ❌ Font imports before you need them — system stack is free and fast.
- ❌ A custom checkbox/radio/select without a keyboard story — use the native element and style it.
- ❌ Per-component `if (themeId === 'retro')` branching — use `ThemeCategory` + body-class stamp + escape-hatch classes.

## When to deviate

- **Custom theme editor**: when users explicitly want to customize beyond the curated set. Not before.
- **Design tokens as CSS variables**: once the theme record grows past ~30 fields or themes need runtime mixing (e.g., "light with user-chosen accent"). Until then, inline style is clearer.
- **Animation library (Framer Motion / Motion One)**: when you need orchestrated sequences (multi-stage welcomes, staggered list entrances, layout animations). A few CSS keyframes scale surprisingly far.
- **Storybook**: once the roster hits ~20 shared components and designers/PMs want to browse.
- **Multi-breakpoint layouts (`md:`/`lg:`/`xl:`)**: once a component has a genuine third layout variant (e.g., tablet-specific split view).
