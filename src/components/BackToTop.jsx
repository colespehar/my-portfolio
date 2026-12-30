import React, { useCallback, useRef } from "react";
import { useScrollFrame } from "../hooks/useScrollFrame.js";

/** Appears once the first screen has scrolled away. */
export default function BackToTop() {
	const link = useRef(null);

	useScrollFrame(
		useCallback(() => {
			link.current.classList.toggle("shown", window.scrollY > window.innerHeight * 0.8);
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
