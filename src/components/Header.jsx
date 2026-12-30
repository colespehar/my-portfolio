import React, { useCallback, useRef } from "react";
import { useScrollFrame } from "../hooks/useScrollFrame.js";

export default function Header() {
	const marker = useRef(null);

	// The brass marker runs along the minute track as the page scrolls.
	useScrollFrame(
		useCallback(() => {
			const doc = document.documentElement;
			const progress = window.scrollY / Math.max(1, doc.scrollHeight - window.innerHeight);
			const travel = doc.clientWidth - 3;
			marker.current.style.transform = `translateX(${Math.min(1, Math.max(0, progress)) * travel}px)`;
		}, [])
	);

	return (
		<header className="site-header">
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
