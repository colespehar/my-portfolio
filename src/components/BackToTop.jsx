import React, { useCallback, useRef } from "react";
import { useScrollFrame } from "../hooks/useScrollFrame.js";

/** Appears once the first screen has scrolled away. On phones, only while scrolling up: it would cover text. */
export default function BackToTop() {
	const link = useRef(null);
	const last = useRef(0);

	useScrollFrame(
		useCallback(() => {
			const { scrollY } = window;
			link.current.classList.toggle("shown", scrollY > window.innerHeight * 0.8);
			if (Math.abs(scrollY - last.current) < 8) return; // A finger resting on the screen.
			link.current.classList.toggle("up", scrollY < last.current);
			last.current = scrollY;
		}, [])
	);

	return (
		<a ref={link} className="back-to-top" href="#top" aria-label="Back to top">
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<path d="M12 19V5M6 11l6-6 6 6" />
			</svg>
		</a>
	);
}
