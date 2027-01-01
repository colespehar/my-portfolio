# colecantcode.dev

Personal portfolio — React 19 + Vite, plain CSS, no UI libraries.

## Getting started

```bash
npm install
npm run dev      # dev server on :5173
npm run build    # production build to dist/
npm run preview  # serve the built output
npm run lint
```

For a clean reinstall: `npx rimraf node_modules dist .vite && npm install`.

## Contact form (Formspree)

The contact form posts to [Formspree](https://formspree.io). The form ID lives
in `.env.production`, which is committed, so every `npm run build` includes it.
To use a different form, take the ID from its endpoint
(`https://formspree.io/f/xyzabcd` → `xyzabcd`), change it there, then rebuild
and upload `dist/` to the host (Porkbun static hosting). The build stops
with an error if the ID is missing. Vite inlines `VITE_*`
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
  components/   Layout, Header, Hero, drawings, pictures, film dialog
  pages/        ProjectPage.jsx, the layout of a project's own page
  machines/     the arcade and the plotter, drawn live on a canvas
  sections/     Work, Experience, Personal, About, Contact
  data/         projects.js (all projects), hardware.js and website.js (the ones with pages), profile.js (jobs and skills)
  hooks/        useScrollFrame.js
  styles/       global.css
  assets/       images (WebP) and fonts
public/media/   project films
public/og/      share pictures for the project pages
```

To change a project, job or skill, edit the files in `src/data/`. A work project
has either an `image` or a `drawing` (a component in `components/Drawings.jsx`).

### Project pages

A personal project with a `page` gets its own page at `/projects/<id>/`. Its
content is in `src/data/hardware.js`, or `website.js` for this site. Every page needs `hero`,
`overview`, `skills`, `system`, `decisions`, `code` and `tools`; the other sections show only when they have content. It needs a 1200 × 630 share picture at
`public/og/<id>.jpg`; the build stops with an error without one. The build also
adds the page to `sitemap.xml`. Projects with
`kind: "Hardware Design"` are listed under that heading, and the rest under "Software".

`website-hero*` and `public/og/website.jpg` are screenshots of the home page, so retake them
when its first screen changes.

The main pictures of the arcade and the plotter are drawn by the code in
`src/machines/`, which loads only on their pages. `arcade-hero*`, `plotter-hero*`,
`plotter-front*` and `plotter-calendar*` are stills of its first frame, so retake
them after changing it. The detail pictures are renders of the CAD models. The
skyline in `arcade-layers*` is a frame of `toronto.js` laid over the render.
`screens.js`, `toronto.js`, `games.js` and `information.js` there draw the arcade's
screens, and `screen-*.png` are their stills. The two calendar stills have no
date on them, so they don't go stale; the pages draw today's over them.

`src/assets/clips/` holds the short silent clips that play while a card is on screen.
The dashboard and cocktail ones are cut from the films in `public/media/`; the
other two are recordings of the main pictures on the project pages.

## Build

`npm run build` runs three steps:

1. `vite build` writes the site to `dist/`.
2. A second Vite build compiles `src/entry-server.jsx` to `dist-ssr/`.
3. `scripts/postbuild.mjs` renders each page into its own HTML file, inlines the
   CSS and deletes `dist-ssr/`.

Visitors therefore see the page before any JavaScript arrives. So the first
render must not read `window` or the clock in a way that differs from the
prerendered HTML. Do that in an effect.

The build rewrites new syntax for older browsers but not new functions, such as
`Object.hasOwn`. Avoid those in anything the home page runs.

The site must be served from the domain root (`base: "/"`).

## Notes

- The headline says "can’t" with the ’t scribbled out. Its `aria-label` gives screen
  readers "cole can code."
- Every animation stops under `prefers-reduced-motion`.
- On the home page the scribble and the three interests drawings loop. The drawings are Lottie files in
  `src/assets/hobbies/`, loaded as they come near the screen and recoloured in `global.css`.
  Anything that moves for more than five seconds needs a pause button (`useAnimation`
  has the state for one, and stops offscreen).
- The site's colours are variables at the top of `global.css`. The terminal sets its own in
  `.terminal`, and `public/404.html` has its own copy.
- The faint bikes, watches, golf clubs and balls behind the page are one repeating tile,
  `src/assets/hobby-pattern.svg`. Its `stroke-opacity` sets how strong they look.
- The terminal's commands are in `Terminal.jsx`. `TOUR` there is what it types by itself. It stops
  when a visitor uses it and starts again after 15 idle seconds, unless
  the visitor ran a command. The four projects it lists are `SELECTED`
  in `src/data/projects.js`.
- Each film in `public/media/` has a captions file (`.en.vtt`). Update it if the film changes.
- The fonts are cut down to basic Latin letters, and Archivo to the one width and
  weights used. Any other character falls back to a system font. Both are under
  the SIL Open Font License (see `src/assets/fonts`).
