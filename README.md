# colecantcode.dev

Personal portfolio — React 19 + Vite, styled with Bootstrap 5.

## Getting started

```bash
npm install
npm run dev      # dev server on :5173
npm run build    # production build to dist/
npm run preview  # serve the built output
npm run lint
```

## Contact form (Formspree)

The contact form posts to [Formspree](https://formspree.io). The form ID lives
in `.env.production`, which is committed, so every `npm run build` includes it.
To use a different form, take the ID from its endpoint
(`https://formspree.io/f/xyzabcd` → `xyzabcd`), change it there, then rebuild
and upload `dist/` to the host (Porkbun static hosting). Vite inlines `VITE_*`
at **build** time, so changing it always needs a new build and upload.

`npm run dev` does not read that file. Without an ID the form opens the
visitor's email app with the message filled in. To test Formspree locally,
`cp .env.example .env` and set `VITE_FORMSPREE_ID`.

Note that `VITE_*` variables are compiled into the client bundle and are
public. A Formspree ID is fine there — it ships in the page HTML by design —
but never expose a real secret this way.

## Layout

```
src/
  components/   Navbar, Hero, project card + modal, error boundary
  sections/     About, Projects, Contact (lazy-loaded)
  data/         projects.js — the project list
  styles/       global.css
  assets/       images (WebP) and Lottie animations
public/media/   project demo videos
```

## Build

`npm run build` runs three steps:

1. `vite build` writes the site to `dist/`.
2. A second Vite build compiles `src/entry-server.jsx` to `dist-ssr/`.
3. `scripts/postbuild.mjs` renders the page into `dist/index.html`, strips CSS
   the site does not use, inlines the rest, and deletes `dist-ssr/`.

Visitors therefore see the page before any JavaScript arrives. Two rules follow:

- The first render must not read `window`, `localStorage` or the date in a way
  that differs from the prerendered HTML. Do that in an effect.
- PurgeCSS keeps classes it finds in the built files. A class name assembled at
  runtime needs an entry in the safelist in `scripts/postbuild.mjs`.

The site must be served from the domain root (`base: "/"`).

## Notes

- The three page sections are `React.lazy`-loaded behind an error boundary,
  so a failed chunk fetch degrades to a retry prompt rather than a blank page.
- The Lottie player (~200KB) is deliberately kept out of the eager bundle via
  a dynamic import in `Hero`. Do not add `lottie-react` to `manualChunks` in
  `vite.config.js` — that would pull it back onto the critical path.
- Project images are WebP. `projects.js` entries with `media.type: "video"`
  must point `preview`/`modal` at an actual video file; the card falls back
  to the poster image otherwise.
- Style project card titles through `.project-card .card-title`. React-Bootstrap
  renders `Card.Title` as a `<div>`, so an `h5` selector never matches it.
- Below 992px everything in a project card is centred (text, tags, buttons);
  from 992px up it is all left-aligned. Change them together.
