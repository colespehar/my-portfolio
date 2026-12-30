import React from "react";
import Header from "./components/Header.jsx";
import Hero from "./components/Hero.jsx";
import BackToTop from "./components/BackToTop.jsx";
import Work from "./sections/Work.jsx";
import Experience from "./sections/Experience.jsx";
import Personal from "./sections/Personal.jsx";
import About from "./sections/About.jsx";
import Contact from "./sections/Contact.jsx";

export default function App() {
	return (
		<>
			<a href="#main" className="skip-link">Skip to main content</a>
			<Header />
			<main id="main" tabIndex={-1}>
				<Hero />
				<Work />
				<Experience />
				<Personal />
				<About />
				<Contact />
			</main>
			<footer className="site-footer">
				<div className="wrap">Cole Spehar, Toronto</div>
			</footer>
			<BackToTop />
		</>
	);
}
