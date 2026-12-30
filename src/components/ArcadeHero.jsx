import React, { useCallback, useRef } from "react";
import frame from "../assets/projects/arcade-hero-frame.webp";
import blocks from "../assets/projects/moving-blocks.png";
import bricks from "../assets/projects/moving-bricks.png";
import cross from "../assets/projects/moving-cross.png";
import hockey from "../assets/projects/moving-hockey.png";
import lava from "../assets/projects/moving-lava.png";
import pong from "../assets/projects/moving-pong.png";
import shooter from "../assets/projects/moving-shooter.png";
import snake from "../assets/projects/moving-snake.png";
import tiles from "../assets/projects/moving-tiles.png";
import toronto from "../assets/projects/moving-toronto.png";
import MotionToggle from "./MotionToggle.jsx";
import { useAnimation } from "../hooks/useAnimation.js";
import { drawFrame, isReady, load, PER_SECOND } from "../utils/recording.js";

const LED = 6; // Canvas pixels to each light.
const FRAMES_EACH = 80; // How long a game stays on before the next.

// Corners are where each screen sits in the 1920 x 1200 render: top left, top
// right, bottom right, bottom left.
const SCREENS = [
	{
		lights: [64, 128],
		corners: [[515.56, 116.77], [929.18, 112.46], [930.14, 1032.31], [528.75, 993.13]],
		list: [toronto, tiles, lava, blocks, hockey],
	},
	{
		lights: [32, 64],
		corners: [[1175.36, 576.56], [1408.44, 586.55], [1401.05, 1065.31], [1171.9, 1043.28]],
		list: [bricks, snake, pong, cross, shooter],
	},
];

/** The CSS transform that puts a w x h box onto four corners. */
function onto(w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
	const [sx, sy] = [x0 - x1 + x2 - x3, y0 - y1 + y2 - y3];
	const [ax, ay, bx, by] = [x1 - x2, y1 - y2, x3 - x2, y3 - y2];
	const det = ax * by - bx * ay;
	const g = (sx * by - bx * sy) / det;
	const k = (ax * sy - sx * ay) / det;
	const m = [
		(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w,
		(x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h,
		0, 0, 1, 0,
		x0, y0, 0, 1,
	];
	return `matrix3d(${m.map((v) => v.toFixed(9)).join()})`;
}

/** Round lights with dark gaps, to multiply over a game. */
function lights(context) {
	const dot = Object.assign(document.createElement("canvas"), { width: LED, height: LED }).getContext("2d");
	dot.fillStyle = "#2b2b2b";
	dot.fillRect(0, 0, LED, LED);
	dot.fillStyle = "#fff";
	dot.arc(LED / 2, LED / 2, LED * 0.43, 0, 7);
	dot.fill();
	return context.createPattern(dot.canvas, "repeat");
}

/** The games playing on both frames, behind a render with its screens cut out. */
export default function ArcadeHero() {
	const root = useRef(null);
	const stage = useRef(null);
	const state = useRef(null);

	const [paused, setPaused] = useAnimation(
		root,
		useCallback((seconds) => {
			state.current ??= {
				sheets: SCREENS.map(({ list }) => list.map(load)),
				contexts: [...stage.current.children].map((c) => c.getContext("2d")),
				shown: -1,
			};
			const now = state.current;
			stage.current.style.transform = `scale(${root.current.clientWidth / 1920})`;
			const over = root.current.querySelector(".over");
			if (!over.src) over.src = frame;
			if (!isReady(over) || !now.sheets.flat().every(isReady)) return;

			now.start ??= seconds;
			const n = Math.floor((seconds - now.start) * PER_SECOND);
			if (n === now.shown) return;
			now.shown = n;
			SCREENS.forEach(({ list }, i) => {
				const context = now.contexts[i];
				// The desk changes game half a turn after the wall.
				const at = n + (i * FRAMES_EACH) / 2;
				const game = Math.floor(at / FRAMES_EACH) % list.length;
				context.globalCompositeOperation = "source-over";
				drawFrame(context, now.sheets[i][game], at % FRAMES_EACH);
				context.globalCompositeOperation = "multiply";
				context.fillStyle = context.lights ??= lights(context);
				context.fillRect(0, 0, context.canvas.width, context.canvas.height);
			});
			root.current.classList.add("ready");
		}, [])
	);

	return (
		<>
			<div ref={root} className="hero-motion" aria-hidden="true">
				<div ref={stage} className="stage">
					{SCREENS.map(({ lights: [w, h], corners }) => (
						<canvas key={w} width={w * LED} height={h * LED} style={{ transform: onto(w * LED, h * LED, corners) }} />
					))}
				</div>
				<img className="over" alt="" />
			</div>
			<MotionToggle paused={paused} onChange={setPaused} label="the main picture" />
		</>
	);
}
