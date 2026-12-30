import React from "react";
import Header from "./Header.jsx";
import BackToTop from "./BackToTop.jsx";

/** Everything every page shares. */
export default function Layout({ children }) {
	return (
		<>
			<a href="#main" className="skip-link">Skip to main content</a>
			<Header />
			<main id="main" tabIndex={-1}>{children}</main>
			<footer className="site-footer">
				<div className="wrap">Cole Spehar, Toronto</div>
			</footer>
			<BackToTop />
		</>
	);
}
