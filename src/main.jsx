import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";

// Global CSS & libraries
import "bootstrap/dist/css/bootstrap.min.css";
import "aos/dist/aos.css";
import "./styles/global.css";

const root = document.getElementById("root");
const app = (
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Production HTML is prerendered (scripts/prerender.mjs); dev serves it empty.
if (root.firstElementChild) ReactDOM.hydrateRoot(root, app);
else ReactDOM.createRoot(root).render(app);
