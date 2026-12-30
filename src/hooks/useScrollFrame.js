import { useEffect } from "react";

/** Runs `draw` at most once a frame while scrolling or resizing. */
export function useScrollFrame(draw) {
	useEffect(() => {
		let frame = 0;
		const ask = () => {
			frame ||= requestAnimationFrame(() => {
				frame = 0;
				draw();
			});
		};
		ask();
		window.addEventListener("scroll", ask, { passive: true });
		window.addEventListener("resize", ask);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener("scroll", ask);
			window.removeEventListener("resize", ask);
		};
	}, [draw]);
}
