import React, { useCallback, useRef } from "react";
import { useScrollFrame } from "../hooks/useScrollFrame.js";

export default function Header() {
	const header = useRef(null);
	const marker = useRef(null);

	// The lume triangle runs along the bezel scale as the page scrolls.
	useScrollFrame(
		useCallback(() => {
			const doc = document.documentElement;
			const progress = window.scrollY / Math.max(1, doc.scrollHeight - window.innerHeight);
			const travel = doc.clientWidth - marker.current.offsetWidth;
			marker.current.style.transform = `translateX(${Math.min(1, Math.max(0, progress)) * travel}px)`;
			header.current.classList.toggle("scrolled", window.scrollY > 24);
		}, [])
	);

	return (
		<header ref={header} className="site-header">
			<div className="wrap">
				<a className="brand" href="/#top">
					colecantcode<span>.dev</span>
				</a>
				<nav aria-label="Main">
					<a href="/#work">Work</a>
					<a href="/#personal">Projects</a>
					<a href="/#about">About</a>
					<a href="/#contact">Contact</a>
				</nav>
			</div>
			<div className="track" aria-hidden="true">
				<i ref={marker} />
			</div>
		</header>
	);
}
