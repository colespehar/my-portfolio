import React, { useCallback, useEffect, useRef } from "react";
import MotionToggle from "./MotionToggle.jsx";
import { useAnimation } from "../hooks/useAnimation.js";
import { drawFrame, isReady, load, PER_SECOND } from "../utils/recording.js";

/**
 * The arcade's screens. Each shows a still until its recording has loaded, or
 * the code for one that is `drawn` as it plays.
 */
export default function Screens({ list }) {
	const root = useRef(null);
	const shown = useRef(-1);
	const live = useRef(null);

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

	const [paused, setPaused] = useAnimation(
		root,
		useCallback((seconds) => {
			const n = Math.floor(seconds * PER_SECOND);
			if (n === shown.current) return;
			shown.current = n;
			if (!live.current) {
				live.current = {};
				import("../machines/live.js").then((m) => (live.current = m.LIVE), () => {});
			}
			for (const canvas of root.current.querySelectorAll("canvas")) {
				const { drawn } = canvas.dataset;
				if (drawn) {
					live.current[drawn]?.(canvas.getContext("2d", { willReadFrequently: true }), n);
					continue;
				}
				const sheet = (canvas.sheet ??= load(canvas.dataset.src));
				if (isReady(sheet)) drawFrame(canvas.getContext("2d"), sheet, n);
			}
		}, [])
	);

	return (
		<div ref={root} className="moving">
			<MotionToggle paused={paused} onChange={setPaused} label="the arcade screens" />
			<ul className="screens">
				{list.map(([still, name, recording, drawn]) => (
					<li key={name}>
						<div className="screen">
							<img src={still} alt="" width="64" height="128" loading="lazy" />
							<canvas data-src={recording} data-drawn={drawn} width="64" height="128" aria-hidden="true" />
						</div>
						<span>{name}</span>
					</li>
				))}
			</ul>
		</div>
	);
}
