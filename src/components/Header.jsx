import React, { useCallback, useRef } from "react";
import { useScrollFrame } from "../hooks/useScrollFrame.js";

export default function Header() {
	const header = useRef(null);

	// A line under the header once the page has moved beneath it.
	useScrollFrame(
		useCallback(() => {
			header.current.classList.toggle("scrolled", window.scrollY > 8);
		}, [])
	);

	return (
		<header className="site-header" ref={header}>
			<div className="wrap">
				<a className="brand" href="/#top">
					colecantcode<span>.dev</span>
				</a>
				<nav aria-label="Main">
					<a href="/#work">Work</a>
					<a href="/#personal">Projects</a>
					<a href="/#about">About</a>
					<a href="/#interests">Interests</a>
					<a href="/#contact">Contact</a>
				</nav>
			</div>
		</header>
	);
}
