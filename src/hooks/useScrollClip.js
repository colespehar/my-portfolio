import { useEffect, useState } from "react";

const VISIBLE = 0.6; // How much of the picture must be on screen.

/**
 * Plays a muted clip while its card is on screen. Nothing downloads before then.
 * Starts paused for visitors who ask for less motion or less data; they can
 * still press play.
 */
export function useScrollClip(ref, clip) {
	const [paused, setPaused] = useState(true);

	useEffect(() => {
		setPaused(window.matchMedia("(prefers-reduced-motion: reduce)").matches || !!navigator.connection?.saveData);
	}, []);

	useEffect(() => {
		const video = ref.current;
		if (!video || !clip || paused) return;
		const card = video.closest(".card, .row");
		let visible = false;

		// The full film opens in a dialog inside the card.
		const wanted = () => visible && !document.hidden && !card.querySelector("dialog[open]");
		const stop = () => {
			video.pause();
			video.classList.remove("playing");
		};
		const sync = () => {
			if (!wanted()) return stop();
			if (!video.paused) return;
			video.muted = true;
			// Scrolling away before it starts is fine. Anything else means the browser won't play it.
			video.play().catch((e) => e.name !== "AbortError" && setPaused(true));
		};
		const shown = () => (wanted() ? video.classList.add("playing") : stop());

		video.addEventListener("playing", shown);
		document.addEventListener("visibilitychange", sync);
		const seen = new IntersectionObserver(
			([entry]) => {
				visible = entry.intersectionRatio >= VISIBLE;
				sync();
			},
			{ rootMargin: "-10% 0px", threshold: VISIBLE }
		);
		seen.observe(video);
		const dialogs = new MutationObserver(sync);
		dialogs.observe(card, { subtree: true, attributes: true, attributeFilter: ["open"] });

		return () => {
			seen.disconnect();
			dialogs.disconnect();
			document.removeEventListener("visibilitychange", sync);
			video.removeEventListener("playing", shown);
			stop();
		};
	}, [ref, clip, paused]);

	const change = (next) => {
		// iPhones saving power only play a video from inside the tap.
		if (!next) ref.current.play().catch(() => {});
		setPaused(next);
	};
	return [paused, change];
}
