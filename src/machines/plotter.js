import { brush, fit, TAU, view } from "./brush.js";
import { clamp, mix, smooth } from "./pixels.js";
import { calendarPlot } from "./calendar-plot.js";
import { SKYLINE } from "./skyline-plot.js";

const SPEED = 1.25;
const DOCK = [-25, 280]; // Marker cap, in the service bay left of the board.
const PAUSE = 0.35;
const SHOWN = 2.8; // How long the finished drawing stays, with its fade.
// Each loop opens on the finished drawing, to match the still picture under it.
const OPENING = 1.8;

/** Points every couple of units along an SVG path. */
function stroke(d, ox = 0, oy = 0, scale = 1) {
	const el = document.createElementNS("http://www.w3.org/2000/svg", "path");
	el.setAttribute("d", d);
	const length = el.getTotalLength(),
		count = Math.max(3, Math.ceil((length * scale) / 2));
	const points = Array.from({ length: count + 1 }, (_, i) => {
		const p = el.getPointAtLength((length * i) / count);
		return [ox + p.x * scale, oy + p.y * scale];
	});
	return { points, length: length * scale };
}
// Handwriting: each letter's width and strokes.
const LETTERS = {
	c: [42, "M38 19 C31 8 13 11 7 25 C0 42 11 55 25 54 C32 54 37 51 41 47"],
	o: [48, "M23 12 C9 12 3 23 3 34 C3 46 11 55 22 55 C36 55 44 44 44 32 C44 20 36 12 23 12 Z"],
	l: [20, "M9 -11 L9 43 Q9 54 18 54"],
	e: [47, "M6 31 C15 31 34 31 42 29 C40 17 32 11 22 12 C9 12 3 23 3 34 C3 46 12 55 25 55 Q35 55 43 48"],
	a: [50, "M41 23 C34 8 16 9 8 23 C0 35 6 54 21 55 C31 56 39 47 42 40", "M42 13 L42 45 Q42 53 49 54"],
	n: [50, "M7 54 L7 13", "M7 28 C13 16 21 12 28 13 C39 13 43 20 43 30 L43 54"],
	d: [49, "M41 24 C35 9 16 9 8 23 C0 39 8 54 22 55 C32 55 39 48 42 40", "M42 -11 L42 54"],
	".": [13, "M8 49 C11 49 12 51 12 53 C12 55 10 56 8 56 C5 56 4 54 4 52 C4 50 6 49 8 49 Z"],
};
function word(s, x, y, scale) {
	return [...s].flatMap((ch) => {
		const [width, ...ds] = LETTERS[ch],
			pieces = ds.map((d) => stroke(d, x, y, scale));
		x += (width + 12) * scale;
		return pieces;
	});
}
/** Turns strokes into timed moves: dock, each stroke, dock. */
function layoutMoves(strokes, duration) {
	const moves = [];
	let time = 0,
		last = DOCK;
	function go(to, length, segment) {
		const span = segment ? 0.9 * length + 10 : 0.59 * length + 21;
		moves.push({ from: last, to, start: time, end: time + span, segment });
		time += span;
		last = to;
	}
	strokes.forEach((segment) => {
		go(segment.points[0], Math.hypot(last[0] - segment.points[0][0], last[1] - segment.points[0][1]));
		go(segment.points.at(-1), segment.length, segment);
	});
	go(DOCK, Math.hypot(last[0] - DOCK[0], last[1] - DOCK[1]));
	return { moves, time, duration };
}
/** Where the pen is at `t`, and what it has drawn. */
function travel(plan, t) {
	const finish = plan.duration - SHOWN;
	const q = clamp((t - PAUSE) / (finish - PAUSE)) * plan.time;
	const drawn = [];
	let at = DOCK,
		down = 0;
	for (const move of plan.moves) {
		if (q <= move.start) break;
		const p = clamp((q - move.start) / (move.end - move.start));
		const f = move.segment ? smooth(p) * 0.36 + p * 0.64 : smooth(p);
		if (move.segment) {
			const pts = move.segment.points,
				n = f * (pts.length - 1),
				j = Math.floor(n);
			const [x, y] = pts[j],
				[nx, ny] = pts[Math.min(pts.length - 1, j + 1)];
			at = [mix(x, nx, n - j), mix(y, ny, n - j)];
			drawn.push([...pts.slice(0, j + 1), at]);
			down = p < 1 ? 1 : 0;
		} else {
			at = [mix(move.from[0], move.to[0], f), mix(move.from[1], move.to[1], f)];
			down = 0;
		}
	}
	return {
		at,
		drawn,
		down,
		alpha: 1 - smooth((t - plan.duration + 0.86) / 0.8),
	};
}
function makePlotter(width, { strokes, duration, framing, boardShadow, ink, inkWidth, place, background }) {
	framing = fit(framing, width);
	const plan = layoutMoves(strokes, duration);
	const scene = view(framing, background);
	let c, linear, round, path, line, oval, screw, shadow, speckle;

	function rail(x, y, w, h) {
		round(
			x,
			y,
			w,
			h,
			2,
			linear(x, y, x, y + h, [
				[0, "#98a5a6"],
				[0.13, "#eff0e9"],
				[0.25, "#9ba7ab"],
				[0.49, "#535d60"],
				[0.55, "#292e32"],
				[0.72, "#879294"],
				[0.86, "#bfc5c1"],
				[1, "#5c6567"],
			]),
			"#434b4d",
		);
		line(x + 2, y + h * 0.53, x + w - 2, y + h * 0.53, "#222c30", 2);
		line(x + 2, y + h * 0.77, x + w - 2, y + h * 0.77, "rgba(206,222,219,.62)");
	}
	function railV(x, y, w, h) {
		round(
			x,
			y,
			w,
			h,
			1.5,
			linear(x, y, x + w, y, [
				[0, "#343f44"],
				[0.17, "#b5c0bf"],
				[0.31, "#ebede4"],
				[0.37, "#989fa0"],
				[0.53, "#3f4a51"],
				[0.63, "#222c30"],
				[0.82, "#778284"],
				[1, "#30393d"],
			]),
			"#444f52",
		);
	}
	function block(x, y, w, h, active = false) {
		round(x + 3, y + 5, w, h, 4, "rgba(15,18,22,.34)");
		const fill = active
			? [
					[0, "#f8cb83"],
					[0.36, "#cd873d"],
					[1, "#8b4b2c"],
				]
			: [
					[0, "#6c787b"],
					[0.27, "#404b50"],
					[1, "#252d31"],
				];
		round(x, y, w, h, 4, linear(x, y, x + w * 0.55, y + h, fill), active ? "#a97544" : "#5a6467");
		line(x + 4, y + 2, x + w - 4, y + 2, active ? "#f4cf9b" : "#818c8d");
	}
	function markerDock() {
		const [x, y] = DOCK;
		block(x - 19, y - 12, 38, 43, true);
		round(x - 9, y - 9, 18, 18, 5, "#6b493e", "#f0b679");
		round(x - 5, y - 8, 10, 15, 3, "#222830", "#9e7670");
		line(x - 5, y + 5, x + 5, y + 5, "#a95d46", 1.4);
		screw(x - 10, y + 21, 2.2);
		screw(x + 10, y + 21, 2.2);
	}

	/** The board, its rails, and the beam and pen over what is drawn so far. */
	function hardware(state) {
		const {
				at: [penX, penY],
				down,
				drawn,
				alpha,
			} = state,
			beam = penX - 18;
		c.save();
		shadow(boardShadow, 25, 10, 17);
		round(27, 37, 873, 491, 4, "#525d60");
		c.restore();
		round(
			25,
			33,
			875,
			490,
			4,
			linear(29, 33, 884, 519, [
				[0, "#b8c2c4"],
				[0.17, "#677476"],
				[0.58, "#b8c1bf"],
				[1, "#505b60"],
			]),
			"#5d686a",
		);
		round(
			43,
			48,
			839,
			459,
			2,
			linear(43, 48, 860, 520, [
				[0, "#fffcf3"],
				[0.42, "#fcfaf1"],
				[1, "#e0e1d8"],
			]),
			"#818b8a",
		);
		c.save();
		c.beginPath();
		c.rect(44, 49, 837, 457);
		c.clip();
		speckle(44, 49, 837, 457, 0.14);
		c.globalAlpha = alpha;
		c.lineCap = "round";
		c.lineJoin = "round";
		drawn.forEach((points) => path(points, null, ink, inkWidth));
		c.restore();
		const left = -92,
			right = 925,
			top = 0,
			bottom = 537;
		railV(left - 4, top + 3, 13, bottom - 1);
		railV(right - 6, top + 3, 13, bottom - 1);
		for (const xx of [106, 328, 584, 792]) {
			block(xx, 10, 18, 33, true);
			block(xx, 510, 18, 31, true);
			screw(xx + 9, 23, 2.1);
			screw(xx + 9, 526, 2.1);
		}
		rail(left - 3, top, right - left + 9, 18);
		rail(left - 3, bottom, right - left + 9, 18);
		for (const yy of [top + 3, bottom + 17]) {
			line(left + 31, yy, 894, yy, "#252c31", 2);
			line(left + 31, yy + 1.3, 894, yy + 1.3, "#707476", 0.7);
		}
		for (const xx of [left - 14, right - 13])
			for (const yy of [top - 8, bottom - 8]) {
				block(xx, yy, 32, 34);
				round(xx + 8, yy + 7, 16, 18, 2, "#232c31", "#556163");
				screw(xx + 5, yy + 5, 1.6);
				screw(xx + 27, yy + 28, 1.6);
			}
		block(900, 94, 62, 64, true);
		round(908, 103, 44, 43, 3, "#473a32", "#bb844c");
		for (let i = 0; i < 8; i++) round(912 + i * 4.8, 109, 2, 23, 1, "#8a7760");
		oval(947, 141, 2.2, 2.2, "#e1d89e");
		markerDock();
		c.save();
		shadow("rgba(35,34,29,.38)", 15, 10, 6);
		round(beam - 6, 13, 16, 527, 2, "#47545b");
		c.restore();
		railV(beam - 7, 10, 16, 533);
		line(beam + 12, 16, beam + 12, 539, "#566060", 2);
		for (const yy of [-4, 521]) {
			block(beam - 15, yy, 34, 38);
			block(beam - 4, yy + 4, 18, 16, true);
			screw(beam - 9, yy + 28, 2);
			screw(beam + 13, yy + 28, 2);
		}
		const cy = penY - 32,
			cx = beam - 28;
		c.save();
		shadow("rgba(35,31,27,.35)", 12, 7, 10);
		round(cx, cy, 57, 48, 5, "#3f484b");
		c.restore();
		block(cx, cy, 57, 48);
		for (const [dx, dy] of [
			[7, 7],
			[49, 7],
			[7, 40],
			[49, 40],
		])
			screw(cx + dx, cy + dy, 2.4);
		block(cx + 15, cy + 10, 26, 26, true);
		oval(cx + 22, cy + 23, 3, 3, "#504339");
		const penTop = penY - 38 - (1 - down) * 4;
		round(
			penX - 5,
			penTop,
			10,
			32,
			3,
			linear(penX - 5, 0, penX + 5, 0, [
				[0, "#0e243b"],
				[0.45, "#4274ad"],
				[1, "#14273d"],
			]),
			"#27343e",
		);
		line(penX - 3, penTop + 7, penX - 3, penTop + 24, "#6a92be", 0.9);
		path(
			[
				[penX - 4, penTop + 28],
				[penX + 4, penTop + 28],
				[penX + 1.4, penY - (1 - down) * 4],
				[penX - 1.4, penY - (1 - down) * 4],
			],
			"#273136",
		);
		oval(penX, penY - (1 - down) * 4, 1.5, 1.4, "#173751");
	}

	return {
		height: framing.height,
		replayOffset: OPENING / SPEED,
		draw(context, seconds) {
			if (c !== context) {
				c = context;
				({ linear, round, path, line, oval, screw, shadow, speckle } = brush(c, framing.scale));
			}
			const time = (seconds * SPEED + duration - OPENING) % duration;
			const state = travel(plan, time);
			const placed = place(time / duration);
			scene.begin(c);
			c.save();
			c.transform(...placed);
			hardware(state);
			c.restore();

			const [a, b, d, e, x0, y0] = placed;
			const [penX, penY] = state.at;
			// Moving beam, carriage, clip, controller, and marker dock.
			return [
				[penX - 16, 540],
				[penX - 18, penY - 90],
				[801, 26],
				[931, 126],
				[DOCK[0], DOCK[1] + 90], // Below the cap, so it stays in view on phones.
			].map(([x, y]) => scene.percent([a * x + d * y + x0, b * x + e * y + y0]));
		},
	};
}

/** At an angle, writing "cole can code." */
export const makeWriting = (width) =>
	makePlotter(width, {
		strokes: [...word("cole", 223, 105, 1.42), ...word("can", 248, 224, 1.42), ...word("code.", 222, 345, 1.42)],
		duration: 12,
		framing: { height: 1200, scale: 1.6, centre: [1069, 440] },
		boardShadow: "rgba(48,40,31,.48)",
		ink: "#163f79",
		inkWidth: 4.15,
		place(part) {
			const turn = Math.sin(TAU * part);
			return [0.933, 0.078 + turn * 0.02, -0.083 + turn * 0.018, 0.967, 644, 139];
		},
		background(c, { linear, rect, glow, speckle }) {
			const all = [-400, -300, 2400, 1500];
			rect(
				...all,
				linear(0, 0, 1600, 900, [
					[0, "#ddd5c7"],
					[0.54, "#c5bdae"],
					[1, "#938e82"],
				]),
			);
			glow(860, 172, 860, "rgba(255,250,224,.6)");
			speckle(...all, 0.24);
		},
	});

function frontPlotter(width, strokes, duration) {
	return makePlotter(width, {
		strokes,
		duration,
		framing: { height: 1080, scale: 1.7, centre: [1050, 442] },
		boardShadow: "rgba(0,0,0,.52)",
		ink: "#193f76",
		inkWidth: 3.2,
		place: () => [0.955, 0, 0, 0.955, 598, 179],
		background(c, { linear, rect, glow, line, speckle }) {
			const all = [-400, -300, 2400, 1500];
			rect(
				...all,
				linear(0, 0, 1600, 900, [
					[0, "#101f2b"],
					[0.6, "#213a49"],
					[1, "#131f28"],
				]),
			);
			glow(1050, 426, 640, "rgba(85,141,156,.27)");
			c.globalAlpha = 0.12;
			for (let x = 492 - 36 * 4; x < 1700; x += 36) line(x, 0, x, 900, "#7695a5");
			for (let y = 80; y < 900; y += 36) line(300, y, 1800, y, "#7695a5");
			c.globalAlpha = 1;
			speckle(...all, 0.24);
		},
	});
}

export const makeSkyline = (width) => frontPlotter(width, SKYLINE.map((d) => stroke(d)), 13);
export const makeCalendar = (width, date) => frontPlotter(width, calendarPlot(date).map((args) => stroke(...args)), 19);
