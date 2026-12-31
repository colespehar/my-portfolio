import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./styles/global.css";

const root = document.getElementById("root");
// The host also serves each page at its file name.
const path = window.location.pathname.replace(/index\.html$/, "");
const app = (
	<React.StrictMode>
		<App path={path} />
	</React.StrictMode>
);

// Production HTML is prerendered (scripts/postbuild.mjs); dev serves it empty.
if (root.firstElementChild) ReactDOM.hydrateRoot(root, app);
else ReactDOM.createRoot(root).render(app);
