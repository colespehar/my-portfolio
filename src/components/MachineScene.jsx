import React, { useCallback, useEffect, useRef, useState } from "react";
import MotionToggle from "./MotionToggle.jsx";
import { useAnimation } from "../hooks/useAnimation.js";

const FRAME = 1 / 31; // Seconds. A touch under two screen refreshes.

const SCENES = {
	arcade: () => import("../machines/arcade.js").then((m) => m.makeArcade),
	writing: () => import("../machines/plotter.js").then((m) => m.makeWriting),
	skyline: () => import("../machines/plotter.js").then((m) => m.makeSkyline),
	calendar: () => import("../machines/plotter.js").then((m) => m.makeCalendar),
};

/**
 * One of the machines at work, drawn over the still picture before it in a
 * `.plate`. The still stays if the drawing can't load. Numbers in the plate
 * ride along with the parts they mark. `held` starts it paused. A `dated` still
 * is only a placeholder, so today's drawing replaces it even then.
 */
export default function MachineScene({ name, label, held: heldNow = false, dated = false, onPause, replay = false }) {
	const root = useRef(null);
	const state = useRef(null);
	const [failed, setFailed] = useState(false);
	const [held] = useState(heldNow); // Only how it starts. Its own button takes over from there.

	const draw = useCallback(
		(seconds) => {
			if (!state.current) {
				const now = (state.current = {});
				// Browsers from before 2023 can lack this; they keep the still.
				if (!CanvasRenderingContext2D.prototype.roundRect) return setFailed(true);
				// Sharp on this screen, and no bigger, so phones have less to draw.
				now.width = Math.min(1920, Math.max(720, Math.round(root.current.clientWidth * window.devicePixelRatio)));
				now.loading = SCENES[name]().then((make) => (now.scene = make(now.width))).catch(() => setFailed(true));
			}
			const now = state.current;
			if (!now.scene) return;
			if (!now.context) {
				const canvas = root.current.firstElementChild;
				[canvas.width, canvas.height] = [now.width, now.scene.height];
				now.context = canvas.getContext("2d", { alpha: false });
				if (!now.context) return setFailed(true);
				now.start = seconds;
			} else if (seconds - now.last < FRAME) return;
			now.last = seconds;
			const plate = root.current.parentElement;
			// Someone tabbing through the numbers needs every part in view.
			const offset = replay ? (now.scene.replayOffset ?? 0) : 0;
				const spots = now.scene.draw(now.context, seconds - now.start + offset, !!plate.querySelector("a:focus-visible"));
			plate.querySelectorAll("a").forEach((mark, i) => {
				// Parts out of the picture have no spot.
				mark.classList.toggle("away", !spots[i]);
				if (!spots[i]) return;
				mark.style.left = `${spots[i][0]}%`;
				mark.style.top = `${spots[i][1]}%`;
			});
			root.current.classList.add("ready");
		},
		[name, replay]
	);
	const [paused, setPaused] = useAnimation(root, draw, held);

	useEffect(() => {
		if (replay) setPaused(false);
	}, [replay, setPaused]);

	useEffect(() => {
		if (!dated || !(held || window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
		draw(0);
		state.current.loading?.then(() => root.current && draw(0));
	}, [dated, held, draw]);

	// While paused, a number whose part is out of the picture has no place to show. Draw every part
	// when someone tabs to a number, as happens when it is playing.
	useEffect(() => {
		if (!paused) return;
		const { parentElement: plate } = root.current;
		const reveal = (e) => {
			if (!state.current?.context || !e.target.matches("a:focus-visible")) return;
			state.current.last = -Infinity;
			draw(root.current.played);
		};
		plate.addEventListener("focusin", reveal);
		return () => plate.removeEventListener("focusin", reveal);
	}, [paused, draw]);

	useEffect(() => {
		if (failed) setPaused(true);
	}, [failed, setPaused]);

	return (
		<>
			<div ref={root} className="hero-motion" aria-hidden="true">
				<canvas />
			</div>
			{!failed && <MotionToggle paused={paused} onChange={(next) => {
				setPaused(next);
				onPause?.(next);
			}} label={label} />}
		</>
	);
}
