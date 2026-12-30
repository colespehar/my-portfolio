import React from "react";
import { prerenderToNodeStream } from "react-dom/static";
import App from "./App.jsx";

export async function render() {
  const { prelude } = await prerenderToNodeStream(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
    // Inline every section in place; the default size limit would move big
    // ones out of line and swap them in with a script.
    { progressiveChunkSize: Infinity }
  );
  let html = "";
  for await (const chunk of prelude) html += chunk;
  return html;
}
