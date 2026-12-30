import React from "react";
import { prerenderToNodeStream } from "react-dom/static";
import App from "./App.jsx";
import { PERSONAL } from "./data/projects.js";

export const projects = PERSONAL.filter((p) => p.page);

export async function render(path) {
  const { prelude } = await prerenderToNodeStream(
    <React.StrictMode>
      <App path={path} />
    </React.StrictMode>,
    // Inline every section in place; the default size limit would move big
    // ones out of line and swap them in with a script.
    { progressiveChunkSize: Infinity }
  );
  let html = "";
  for await (const chunk of prelude) html += chunk;
  return html;
}
