import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./styles/global.css";
import "./styles/dial.css";

const root = document.getElementById("root");
const app = (
	<React.StrictMode>
		<App path={window.location.pathname} />
	</React.StrictMode>
);

// Production HTML is prerendered (scripts/postbuild.mjs); dev serves it empty.
if (root.firstElementChild) ReactDOM.hydrateRoot(root, app);
else ReactDOM.createRoot(root).render(app);
