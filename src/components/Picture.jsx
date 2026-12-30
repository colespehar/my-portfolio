import React, { useEffect, useRef } from "react";

/**
 * A project picture: black and white until its card is hovered. Touch screens
 * have no hover, so there the picture turns to colour while mid-screen.
 */
export default function Picture({ position, ...img }) {
	const frame = useRef(null);

	useEffect(() => {
		if (!window.matchMedia("(hover: none)").matches) return;
		const seen = new IntersectionObserver(
			([entry]) => entry.target.closest(".card, .row").classList.toggle("in-colour", entry.isIntersecting),
			{ rootMargin: "-28% 0px" }
		);
		seen.observe(frame.current);
		return () => seen.disconnect();
	}, []);

	return (
		<div className="picture" ref={frame}>
			<img {...img} loading="lazy" decoding="async" style={position && { objectPosition: position }} />
		</div>
	);
}
