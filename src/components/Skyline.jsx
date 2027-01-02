import React, { useEffect, useRef } from "react";
import { SKYLINE_PARTS } from "../machines/skyline-plot.js";

const STROKES = SKYLINE_PARTS.flatMap(([part, path]) => path.split(/ (?=M)/).map((d) => [part, d]));

/** The plotter's Toronto drawing, drawn once as it scrolls into view. */
export default function Skyline() {
	const root = useRef(null);

	useEffect(() => {
		const svg = root.current;
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		if (svg.getBoundingClientRect().top < window.innerHeight) return;
		svg.classList.add("blank");
		const seen = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) return;
				svg.classList.replace("blank", "drawing");
				seen.disconnect();
			},
			{ threshold: 0.3 }
		);
		seen.observe(svg);
		return () => {
			seen.disconnect();
			svg.classList.remove("blank");
		};
	}, []);

	return (
		<svg ref={root} className="skyline" viewBox="96 90 737 370" aria-hidden="true" focusable="false">
			{STROKES.map(([part, d], i) => (
				<path key={d} className={part} d={d} pathLength="1" style={{ "--i": i }} />
			))}
		</svg>
	);
}
