import { useEffect } from "react";

/** Runs `draw({ x })` at most once a frame while scrolling, resizing or moving the mouse. */
export function useScrollFrame(draw) {
	useEffect(() => {
		let frame = 0;
		let x = 0;
		const ask = () => {
			frame ||= requestAnimationFrame(() => {
				frame = 0;
				draw({ x });
			});
		};
		const onMove = (e) => {
			x = e.clientX / window.innerWidth;
			ask();
		};
		ask();
		window.addEventListener("scroll", ask, { passive: true });
		window.addEventListener("resize", ask);
		window.addEventListener("pointermove", onMove, { passive: true });
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener("scroll", ask);
			window.removeEventListener("resize", ask);
			window.removeEventListener("pointermove", onMove);
		};
	}, [draw]);
}
