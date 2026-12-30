// Turns the client build into the page we ship: prerendered HTML with the CSS
// inlined, so the first paint does not wait for any other file.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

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
for (const id of ["hero", "work", "experience", "personal", "about", "contact"]) {
  if (!markup.includes(`id="${id}"`)) throw new Error(`postbuild: #${id} was not prerendered`);
}
// Without the form ID the contact form only opens the visitor's email app.
if (!markup.includes("https://formspree.io/f/")) throw new Error("postbuild: VITE_FORMSPREE_ID is not set (see .env.production)");
let html = fs.readFileSync(page, "utf8");
html = replaceOnce(html, '<div id="root"></div>', `<div id="root">${markup}</div>`, "the page");

// 2. Inline the CSS.
const [cssFile, ...extra] = fs.readdirSync(assets).filter((f) => f.endsWith(".css"));
if (!cssFile || extra.length) throw new Error("postbuild: expected exactly one stylesheet");
const cssPath = path.join(assets, cssFile);
const css = fs.readFileSync(cssPath, "utf8").trim();
html = replaceOnce(html, /<link rel="stylesheet"[^>]*>/, `<style>${css}</style>`, "the CSS");

fs.writeFileSync(page, html);
fs.rmSync(cssPath);
fs.rmSync(SSR, { recursive: true });
const kb = (n) => `${(n / 1024).toFixed(0)}KB`;
console.log(`postbuild: CSS ${kb(css.length)}, index.html ${kb(html.length)}`);
