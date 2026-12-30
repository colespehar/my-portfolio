import { useEffect } from "react";

const SETTLE = 120; // Ignore a mouse that is only passing over.
const TOUCH_SECONDS = 5; // No hover to stop it, so it stops itself.

/**
 * Plays a muted clip while its card is hovered or holds keyboard focus. Nothing
 * downloads before then. Touch screens have no hover, so there the clip plays
 * for a few seconds when the card reaches mid-screen. Off for reduced motion.
 */
export function useHoverClip(ref) {
	useEffect(() => {
		const video = ref.current;
		if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		const card = video.closest(".card, .row");
		const touch = window.matchMedia("(hover: none)").matches;
		let wait;
		let wanted = false;

		const start = () => {
			// The full film opens in a dialog inside the card.
			if (wanted || card.querySelector("dialog[open]")) return;
			wanted = true;
			wait = setTimeout(() => {
				video.muted = true;
				video.currentTime = 0;
				video.play().catch(() => {});
			}, SETTLE);
		};
		const stop = () => {
			wanted = false;
			clearTimeout(wait);
			video.pause();
			video.classList.remove("playing");
		};
		const shown = () => (wanted ? video.classList.add("playing") : video.pause());

		const listeners = new AbortController();
		const on = (target, type, run) => target.addEventListener(type, run, { signal: listeners.signal });
		on(video, "playing", shown);
		let seen;
		if (touch) {
			if (navigator.connection?.saveData) return () => listeners.abort();
			on(video, "timeupdate", () => video.currentTime > TOUCH_SECONDS && stop());
			seen = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()), {
				rootMargin: "-35% 0px",
				threshold: 0.5,
			});
			seen.observe(video);
		} else {
			on(card, "pointerenter", start);
			on(card, "pointerleave", stop);
			on(card, "focusin", (e) => {
				if (e.target.closest("dialog")) stop();
				else if (e.target.matches(":focus-visible")) start();
			});
			on(card, "focusout", (e) => !card.contains(e.relatedTarget) && !card.matches(":hover") && stop());
		}
		return () => {
			stop();
			seen?.disconnect();
			listeners.abort();
		};
	}, [ref]);
}
