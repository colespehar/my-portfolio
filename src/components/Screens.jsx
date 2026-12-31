import React, { useCallback, useEffect, useRef, useState } from "react";
import MotionToggle from "./MotionToggle.jsx";
import { useAnimation } from "../hooks/useAnimation.js";

const PER_SECOND = 30;

/** The arcade's screens, each a still until the code that draws it has loaded. */
export default function Screens({ list }) {
	const root = useRef(null);
	const shown = useRef(-1);
	const draw = useRef(null);

	// Screens below the fold start dark and switch on as they scroll into view.
	useEffect(() => {
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		const seen = new IntersectionObserver(
			(entries) => {
				entries.filter((e) => e.isIntersecting).forEach(({ target }, i) => {
					target.firstElementChild.style.animationDelay = `${i * 90}ms`;
					target.lastElementChild.style.animationDelay = `${i * 90}ms`;
					target.classList.replace("off", "on");
					seen.unobserve(target);
				});
			},
			{ threshold: 0.35 }
		);
		const screens = [...root.current.querySelectorAll(".screen")];
		for (const screen of screens) {
			if (screen.getBoundingClientRect().top < window.innerHeight) continue;
			screen.classList.add("off");
			seen.observe(screen);
		}
		return () => {
			seen.disconnect();
			screens.forEach((s) => s.classList.remove("off"));
		};
	}, []);

	const [failed, setFailed] = useState(false);
	const [paused, setPaused] = useAnimation(
		root,
		useCallback((seconds) => {
			const n = Math.floor(seconds * PER_SECOND);
			if (n === shown.current) return;
			shown.current = n;
			if (!draw.current) {
				draw.current = () => {};
				import("../machines/screens.js").then((m) => (draw.current = m.drawTile), () => setFailed(true));
			}
			for (const canvas of root.current.querySelectorAll("canvas")) {
				const context = canvas.getContext("2d", { willReadFrequently: true });
				if (!context) return setFailed(true);
				draw.current(context, canvas.dataset.screen, n / PER_SECOND);
			}
		}, [])
	);

	// The calendar's still has no date on it, so without motion draw today's once.
	useEffect(() => {
		if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		import("../machines/screens.js").then((m) => {
			const canvas = root.current?.querySelector("[data-screen=calendar]");
			const context = canvas?.getContext("2d");
			if (context) m.drawTile(context, "calendar", 0);
		}, () => {});
	}, []);

	useEffect(() => {
		if (failed) setPaused(true);
	}, [failed, setPaused]);

	return (
		<div ref={root} className="moving">
			{!failed && <MotionToggle paused={paused} onChange={setPaused} label="the arcade screens" />}
			<ul className="screens">
				{list.map(({ id, name, still }) => (
					<li key={id}>
						<div className="screen">
							<img src={still} alt="" width="64" height="128" loading="lazy" />
							<canvas data-screen={id} width="64" height="128" aria-hidden="true" />
						</div>
						<span>{name}</span>
					</li>
				))}
			</ul>
		</div>
	);
}
