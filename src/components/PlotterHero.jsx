import React, { useCallback, useRef } from "react";
import base from "../assets/projects/plotter-hero-base.webp";
import beamSheet from "../assets/projects/plotter-hero-beam.webp";
import penSheet from "../assets/projects/plotter-hero-pen.webp";
import MotionToggle from "./MotionToggle.jsx";
import { useAnimation } from "../hooks/useAnimation.js";
import { arc, follow, plan } from "../utils/plotter.js";
import { isReady, load } from "../utils/recording.js";

// The render's camera: turns millimetres in the CAD model into pixels in the
// 1920 x 1200 picture.
const CAMERA = [
	[2959.88, -105.547, -343.004, 1.30819e+06],
	[59.7901, -2871.63, -279.693, 3.15396e+06],
	[0.20778, -0.109945, -0.971977, 3064.95],
];
const project = (x, y, z) => {
	const [u, v, w] = CAMERA.map((r) => r[0] * x + r[1] * y + r[2] * z + r[3]);
	return [u / w, v / w];
};

// The beam and pen were rendered at a grid of positions, since perspective
// shows more of one side as they move. `x` and `y` are how far they moved from
// where the model has them, and `centre` is the middle of each small picture.
const BEAM = { w: 170, h: 1150, centre: [565, 457, 46], x: [-664.5, 510, 30], y: [0, 0, 1] };
const CARRIAGE = { w: 250, h: 230, centre: [601, 439, 100], x: [-664.5, 510, 15], y: [-360, 360, 7] };
const PEN = [609.5, 457];
const COLUMNS = 15;

const nearest = (value, [from, to, count]) =>
	count === 1 ? 0 : Math.min(count - 1, Math.max(0, Math.round(((value - from) / (to - from)) * (count - 1))));

function place(context, sheet, { w, h, centre: [cx, cy, cz], x, y }, dx, dy) {
	const n = nearest(dy, y) * x[2] + nearest(dx, x);
	const [px, py] = project(cx + dx, cy + dy, cz);
	context.drawImage(sheet, (n % COLUMNS) * w, Math.floor(n / COLUMNS) * h, w, h, px - w / 2, py - h / 2, w, h);
}

// Handwriting for the letters needed. Lowercase letters are 1 tall; each gives
// its width and strokes.
const ring = arc(0.5, 0.5, 0.5, 0, 360);
const LETTERS = {
	c: [0.9, [arc(0.5, 0.5, 0.5, 45, 315)]],
	o: [1, [arc(0.5, 0.5, 0.5, 90, 450)]],
	l: [0, [[[0, 1.6], [0, 0]]]],
	e: [1, [[[0, 0.5], ...arc(0.5, 0.5, 0.5, 0, 315)]]],
	a: [1, [ring, [[1, 1], [1, 0]]]],
	n: [0.9, [[[0, 1], [0, 0]], [[0, 0.5], ...arc(0.45, 0.55, 0.45, 180, 0), [0.9, 0]]]],
	d: [1, [ring, [[1, 1.6], [1, 0]]]],
	".": [0.1, [arc(0.05, 0.05, 0.05, 0, 360)]],
};
function write(word, left, bottom, size) {
	let x = left;
	return [...word].flatMap((letter) => {
		const [width, strokes] = LETTERS[letter];
		const placed = strokes.map((points) => points.map(([px, py]) => [x + px * size, bottom + py * size]));
		x += (width + 0.32) * size;
		return placed;
	});
}
const PLAN = plan([...write("cole", 170, 600, 140), ...write("can", 170, 360, 140), ...write("code.", 170, 120, 140)], 700);

/** The plotter writing on its board, drawn over the still render. */
export default function PlotterHero() {
	const root = useRef(null);
	const canvas = useRef(null);
	const state = useRef(null);

	const [paused, setPaused] = useAnimation(
		root,
		useCallback((seconds) => {
			const now = (state.current ??= { beam: load(beamSheet), pen: load(penSheet) });
			const over = root.current.querySelector(".over");
			if (!over.src) over.src = base;
			if (![over, now.beam, now.pen].every(isReady)) return;

			now.start ??= seconds;
			const { at, drawn, ink } = follow(PLAN, seconds - now.start);
			const [dx, dy] = [at[0] - PEN[0], at[1] - PEN[1]];
			const context = canvas.current.getContext("2d");
			context.clearRect(0, 0, 1920, 1200);
			context.globalAlpha = ink;
			context.beginPath();
			for (const points of drawn) points.forEach((p, i) => context[i ? "lineTo" : "moveTo"](...project(...p, 0)));
			Object.assign(context, { strokeStyle: "#1b3f94", lineWidth: 8, lineCap: "round", lineJoin: "round" });
			context.stroke();
			context.globalAlpha = 1;
			place(context, now.beam, BEAM, dx, 0);
			place(context, now.pen, CARRIAGE, dx, dy);

			// The first two numbers mark the beam and the pen, so they ride along.
			const [beamMark, penMark] = root.current.parentElement.querySelectorAll("a");
			const ride = (mark, point) => {
				const [px, py] = project(...point);
				mark.style.left = `${px / 19.2}%`;
				mark.style.top = `${py / 12}%`;
			};
			ride(beamMark, [565 + dx, 905, 66]);
			ride(penMark, [601 + dx, 372 + dy, 84]);
			root.current.classList.add("ready");
		}, [])
	);

	return (
		<>
			<div ref={root} className="hero-motion" aria-hidden="true">
				<img className="over" alt="" />
				<canvas ref={canvas} className="over" width="1920" height="1200" />
			</div>
			<MotionToggle paused={paused} onChange={setPaused} label="the main picture" />
		</>
	);
}
