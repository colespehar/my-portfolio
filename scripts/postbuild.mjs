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
  if (html.search(pattern) < 0) throw new Error(`postbuild: could not insert ${what}`);
  return html.replace(pattern, () => replacement);
}

// 1. Prerender.
const { render, projects } = await import(pathToFileURL(path.resolve(SSR, "entry-server.js")));
const markup = await render("/");
for (const id of ["hero", "work", "experience", "personal", "about", "contact"]) {
  if (!markup.includes(`id="${id}"`)) throw new Error(`postbuild: #${id} was not prerendered`);
}
// Without the form ID the contact form only opens the visitor's email app.
if (!markup.includes("https://formspree.io/f/")) throw new Error("postbuild: VITE_FORMSPREE_ID is not set (see .env.production)");
const template = fs.readFileSync(page, "utf8");
let html = template;
html = replaceOnce(html, '<div id="root"></div>', `<div id="root">${markup}</div>`, "the page");

// 2. Inline the CSS.
const [cssFile, ...extra] = fs.readdirSync(assets).filter((f) => f.endsWith(".css"));
if (!cssFile || extra.length) throw new Error("postbuild: expected exactly one stylesheet");
const cssPath = path.join(assets, cssFile);
const css = fs.readFileSync(cssPath, "utf8").trim();
const inlineCss = (doc) => replaceOnce(doc, /<link rel="stylesheet"[^>]*>/, `<style>${css}</style>`, "the CSS");
html = inlineCss(html);

fs.writeFileSync(page, html);

// 3. One HTML file for each project with a `page`, with its own head tags.
const SITE = "https://colecantcode.dev";
const esc = (t) => t.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
for (const { id, title, page: { description, imageAlt } } of projects) {
  const ogImage = `/og/${id}.jpg`;
  if (!fs.existsSync(path.join(DIST, ogImage))) throw new Error(`postbuild: public${ogImage} is missing`);
  const url = `/projects/${id}/`;
  const body = await render(url);
  if (!body.includes('class="wrap project"')) throw new Error(`postbuild: ${url} did not render its project`);
  let doc = inlineCss(replaceOnce(template, '<div id="root"></div>', `<div id="root">${body}</div>`, url));
  const fullTitle = `${title} — Cole Spehar`;
  doc = replaceOnce(doc, /<title>[^<]*<\/title>/, `<title>${esc(fullTitle)}</title>`, "title");
  doc = replaceOnce(doc, /(<link rel="canonical" href=")[^"]*/, `<link rel="canonical" href="${SITE}${url}`, "canonical");
  const meta = {
    'name="description"': description,
    'property="og:type"': "article",
    'property="og:title"': fullTitle,
    'property="og:description"': description,
    'property="og:url"': SITE + url,
    'property="og:image"': SITE + ogImage,
    'property="og:image:alt"': imageAlt,
    'name="twitter:title"': fullTitle,
    'name="twitter:description"': description,
    'name="twitter:image"': SITE + ogImage,
    'name="twitter:image:alt"': imageAlt,
  };
  for (const [key, value] of Object.entries(meta)) {
    doc = replaceOnce(doc, new RegExp(`<meta\\s+${key}\\s+content="[^"]*"`), `<meta ${key} content="${esc(value)}"`, key);
  }
  doc = replaceOnce(doc, /<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/, "", "no Person data");
  const dir = path.join(DIST, "projects", id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), doc);
}

// 4. Sitemap.
const map = path.join(DIST, "sitemap.xml");
const entries = projects.map(({ id }) => `  <url>\n    <loc>${SITE}/projects/${id}/</loc>\n  </url>\n`).join("");
fs.writeFileSync(map, replaceOnce(fs.readFileSync(map, "utf8"), "</urlset>", `${entries}</urlset>`, "sitemap entries"));

fs.rmSync(cssPath);
fs.rmSync(SSR, { recursive: true });
const kb = (n) => `${(n / 1024).toFixed(0)}KB`;
console.log(`postbuild: CSS ${kb(css.length)}, index.html ${kb(html.length)}`);
