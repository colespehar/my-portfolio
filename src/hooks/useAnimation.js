import { useEffect, useState } from "react";

/**
 * Calls `frame(seconds)` on every screen refresh while `ref` is on screen and
 * not paused. `seconds` counts only the time spent playing. Starts paused for
 * visitors who ask for reduced motion, or when `held`; they can still press play.
 */
export function useAnimation(ref, frame, held = false) {
	const [paused, setPaused] = useState(true);

	useEffect(() => {
		setPaused(held || window.matchMedia("(prefers-reduced-motion: reduce)").matches);
	}, [held]);

	useEffect(() => {
		if (paused) return;
		let request = 0;
		let last = 0;
		const tick = (now) => {
			// Long gaps, such as a hidden tab, do not count.
			ref.current.played = (ref.current.played ?? 0) + Math.min(100, last ? now - last : 0) / 1000;
			last = now;
			frame(ref.current.played);
			request = requestAnimationFrame(tick);
		};
		const seen = new IntersectionObserver(([entry]) => {
			cancelAnimationFrame(request);
			last = 0;
			if (entry.isIntersecting) request = requestAnimationFrame(tick);
		});
		seen.observe(ref.current);
		return () => {
			seen.disconnect();
			cancelAnimationFrame(request);
		};
	}, [ref, frame, paused]);

	return [paused, setPaused];
}
