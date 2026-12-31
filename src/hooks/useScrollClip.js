import { useEffect } from "react";

const VISIBLE_FRACTION = 0.6;

/** Play a muted card preview while it is in the active part of the viewport. */
export function useScrollClip(ref, clip) {
	useEffect(() => {
		const video = ref.current;
		if (!video || !clip || !("IntersectionObserver" in window)) return;
		const card = video.closest(".card, .row") ?? video.parentElement;
		const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
		const listeners = new AbortController();
		let visible = false;

		const shouldPlay = () =>
			visible && !document.hidden && !reducedMotion.matches && !navigator.connection?.saveData
			&& !card.querySelector("dialog[open]");

		function pause() {
			video.pause();
			video.classList.remove("playing");
		}
		function sync() {
			if (!shouldPlay()) {
				pause();
				return;
			}
			if (video.paused) {
				video.muted = true;
				video.play().catch(() => {});
			}
		}

		video.addEventListener("playing", () => {
			if (shouldPlay()) video.classList.add("playing");
			else pause();
		}, { signal: listeners.signal });
		document.addEventListener("visibilitychange", sync, { signal: listeners.signal });
		reducedMotion.addEventListener("change", sync, { signal: listeners.signal });

		const observer = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting && entry.intersectionRatio >= VISIBLE_FRACTION;
			sync();
		}, { rootMargin: "-10% 0px", threshold: VISIBLE_FRACTION });
		observer.observe(video);

		const dialogs = new MutationObserver(sync);
		dialogs.observe(card, { subtree: true, attributes: true, attributeFilter: ["open"] });

		return () => {
			observer.disconnect();
			dialogs.disconnect();
			listeners.abort();
			pause();
		};
	}, [ref, clip]);
}
