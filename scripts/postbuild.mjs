// Turns the client build into the page we ship: prerendered HTML with only the
// CSS it needs, inlined. Together these let the first paint happen before any
// other file arrives; either one alone gains little.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { PurgeCSS } from "purgecss";

const DIST = "dist";
const SSR = "dist-ssr";
const page = path.join(DIST, "index.html");
const assets = path.join(DIST, "assets");

function replaceOnce(html, pattern, replacement, what) {
  const out = html.replace(pattern, () => replacement);
  if (out === html) throw new Error(`postbuild: could not insert ${what}`);
  return out;
}

// 1. Prerender.
const { render } = await import(pathToFileURL(path.resolve(SSR, "entry-server.js")));
const markup = await render();
for (const id of ["hero", "about", "projects", "contact"]) {
  if (!markup.includes(`id="${id}"`)) throw new Error(`postbuild: #${id} was not prerendered`);
}
let html = fs.readFileSync(page, "utf8");
html = replaceOnce(html, '<div id="root"></div>', `<div id="root">${markup}</div>`, "the page");
fs.writeFileSync(page, html);

// 2. Drop unused CSS.
const [cssFile, ...extra] = fs.readdirSync(assets).filter((f) => f.endsWith(".css"));
if (!cssFile || extra.length) throw new Error("postbuild: expected exactly one stylesheet");
const cssPath = path.join(assets, cssFile);
const [{ css }] = await new PurgeCSS().purge({
  content: [page, `${assets}/!(HobbyAnimations)*.js`],
  css: [cssPath],
  safelist: {
    // Classes react-bootstrap assembles at runtime.
    standard: [
      /^modal/, /^navbar/, /^nav-/, /^collaps/, /^fade/, /^show$/, /^btn/, /^alert/, /^badge/,
      /^form-/, /^is-invalid$/, /^invalid-/, /^ratio/, /^col-/, /^row-cols/, /^aos-/,
    ],
    greedy: [/data-aos/, /data-bs-theme/],
  },
  variables: true,
  keyframes: true,
});

// 3. Inline it.
html = replaceOnce(html, /<link rel="stylesheet"[^>]*>/, `<style>${css}</style>`, "the CSS");
fs.writeFileSync(page, html);
const kb = (n) => `${(n / 1024).toFixed(0)}KB`;
console.log(`postbuild: CSS ${kb(fs.statSync(cssPath).size)} -> ${kb(css.length)}, index.html ${kb(html.length)}`);
fs.rmSync(cssPath);
fs.rmSync(SSR, { recursive: true });
