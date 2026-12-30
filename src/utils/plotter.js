// Moves for the plotter animations, in millimetres from the board's lower left
// corner, as in the CAD model.
export const DOCK = [-55, 457];

const HOLD = 3.5;
const FADE = 0.8;

/** Turns strokes (lists of points) into timed moves: dock, each stroke, dock. */
export function plan(strokes, speed = 520) {
	const moves = [];
	let at = DOCK;
	let start = 0.6;
	const go = (to, rate, stroke) => {
		const time = Math.max(0.001, Math.hypot(to[0] - at[0], to[1] - at[1]) / rate);
		moves.push({ from: at, to, start, end: (start += time), stroke });
		at = to;
	};
	strokes.forEach((points, stroke) => {
		go(points[0], 900);
		points.slice(1).forEach((p) => go(p, speed, stroke));
	});
	go(DOCK, 900);
	return { moves, strokes, done: start };
}

/** Where the pen is after `seconds`, and what it has drawn. */
export function follow({ moves, strokes, done }, seconds) {
	const t = seconds % (done + HOLD + FADE);
	const drawn = strokes.map((points) => [points[0]]);
	let at = DOCK;
	for (const { from, to, start, end, stroke } of moves) {
		if (t < start) break;
		const part = Math.min(1, (t - start) / (end - start));
		at = [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part];
		if (stroke !== undefined) drawn[stroke].push(at);
	}
	return {
		at,
		drawn: drawn.filter((points) => points.length > 1),
		ink: Math.min(1, Math.max(0, (done + HOLD + FADE - t) / FADE)),
	};
}

/** Points along part of a circle, angles in degrees. */
export function arc(cx, cy, r, from, to) {
	const steps = Math.ceil(Math.abs(to - from) / 9);
	return Array.from({ length: steps + 1 }, (_, i) => {
		const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
		return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
	});
}
