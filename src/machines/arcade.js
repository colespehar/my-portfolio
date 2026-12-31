import { brush, fit, makeCanvas, makeWood, TAU, view } from "./brush.js";
import { clamp, smooth } from "./pixels.js";
import { drawScreen } from "./screens.js";
import { sceneAt, SCENES } from "./toronto.js";

const LOOP = 40; // Seconds for both frames to go through all their games.
const SPEED = 1.25;
const FADE = 0.25; // A game giving way to the next.
const CUT = 0.4; // A close-up giving way to another shot.
const RESTART = 0.8; // The end giving way to the beginning.

const NIGHT = { scene: SCENES[0], amount: 0 };

// What the picture shows, in order. A wide shot starts `from` a point in LOOP.
const SHOTS = [
	{ length: 2, from: 0, sky: NIGHT },
	{ length: 4, show: "toronto" },
	{ length: 3, show: "montreal" },
	{ length: 2, from: 8.2 },
	{ length: 3, from: 10.2, show: "blocks" },
	{ length: 4, from: 13.2 },
	{ length: 7.5, from: 21.5 },
	{ length: 7.5, from: 30.5 },
];
const TOTAL = SHOTS.reduce((sum, { length }) => sum + length, 0);

/** The shot on at `time`, how far in it is, and the shots around it. */
function shotAt(time) {
	let n = 0;
	while (time >= SHOTS[n].length) time -= SHOTS[n++].length;
	return { shot: SHOTS[n], into: time, before: SHOTS[n - 1], after: SHOTS[n + 1] };
}

// Each frame's turn-taking.
const WALL = ["toronto-skyline", "falling-blocks", "brick-breaker", "light-cycles"];
const DESK = ["montreal-canadiens", "snake", "light-cycles", "toronto-skyline"];

const FRAMING = { height: 1200, scale: 1.42, centre: [1003, 425] };

/** Which game is on `time` seconds in, and how far through it is. */
function playing(time, games) {
	const slot = LOOP / games.length;
	const within = time % slot;
	const game = games[Math.floor((time % LOOP) / slot)];
	let at = (8 * within) / slot;
	if (game === "falling-blocks") at = within;
	// The hockey game is over well before its turn is.
	if (game === "montreal-canadiens") at = Math.min(7.9, within * 2);
	return { game, at, fade: 0.82 * Math.max(0, 1 - Math.min(within, slot - within) / FADE) };
}

/** An LED panel, redrawn only when its picture changes. */
function makeScreen(desk) {
	const pixels = desk ? makeCanvas(32, 64) : makeCanvas(64, 128);
	const lit = makeCanvas(384, 768);
	const p = pixels.getContext("2d", { willReadFrequently: true });
	const l = lit.getContext("2d");
	l.imageSmoothingEnabled = false;

	// Dark lines between the lights. The desk has half as many, twice the size.
	const size = desk ? 12 : 6;
	const cell = makeCanvas(size, size);
	const gaps = cell.getContext("2d");
	gaps.scale(size / 6, size / 6);
	gaps.fillStyle = "#080d13";
	gaps.fillRect(0, 0, 6, 6);
	gaps.clearRect(0.7, 0.7, 4.6, 4.6);
	const grid = l.createPattern(cell, "repeat");

	let last;
	return {
		pixels,
		show({ game, at, sky }) {
			// The skyline is slow to draw and hardly moves.
			const rate = game === "toronto-skyline" ? 10 : 30;
			const frame = Math.floor(at * rate);
			const key = [game, frame, sky?.scene.label, sky?.amount].join();
			if (key === last) return lit;
			last = key;
			drawScreen(p, game, frame / rate, sky);
			l.globalAlpha = 1;
			l.drawImage(pixels, 0, 0, 384, 768);
			l.globalAlpha = 0.7;
			l.fillStyle = grid;
			l.fillRect(0, 0, 384, 768);
			return lit;
		},
	};
}

function background(shelf, c, { linear, rect, glow, path, line, speckle }) {
	const all = [-400, -300, 2400, 1500];
	rect(
		...all,
		linear(0, 0, 1600, 900, [
			[0, "#0b121c"],
			[0.55, "#152734"],
			[1, "#11181f"],
		]),
	);
	glow(1210, 281, 680, "rgba(100,155,178,.28)");
	if (shelf) {
		// Where the wall meets the shelf.
		path(
			[
				[-400, 802],
				[2000, 658],
				[2000, 1200],
				[-400, 1200],
			],
			linear(0, 699, 120, 900, [
				[0, "#1c2b34"],
				[1, "#0a1119"],
			]),
		);
		line(-400, 802, 2000, 658, "#293940", 1);
	}
	speckle(...all, 0.24);
	glow(975, 330, 460, "rgba(27,144,194,.11)");
}

const lean = (desk) => (desk ? -0.028 : 0.035);

/** A spot on the front of a cabinet, `across` and `down` from its top left. */
const spot = ({ x, y, shear, desk }, across, down) => [x + across + lean(desk) * down, y + shear * across + down];

/** The wall and desk arcades side by side, taking turns through their games. */
export function makeArcade(width) {
	const framing = fit(FRAMING, width);
	const screens = [makeScreen(false), makeScreen(true)];
	const wood = makeWood();
	const scene = view(framing, (...to) => background(true, ...to));
	const bareWall = view(framing, (...to) => background(false, ...to));
	const outgoing = makeCanvas(width, framing.height);
	let c, linear, rect, round, path, line, oval, shadow, glow;

	function cabinet({ x, y, w, h, shear, depth, desk = false }, screen, { fade, ...shown }) {
		const z = depth,
			ky = shear,
			vx = lean(desk);
		const pt = (across, down) => [x + across + vx * down, y + ky * across + down];
		const a = pt(0, 0),
			b = pt(w, 0),
			d = pt(w, h);
		const off = ([xx, yy]) => [xx + z, yy - z * 0.47];
		path(
			[a, off(a), off(b), b],
			linear(x, y - z, x + w, y + 20, [
				[0, "#a36a43"],
				[0.45, "#deab72"],
				[1, "#815031"],
			]),
		);
		path(
			[b, off(b), off(d), d],
			linear(b[0], b[1], off(d)[0], off(d)[1], [
				[0, "#78472e"],
				[0.48, "#51311f"],
				[1, "#2a1c17"],
			]),
		);
		line(...off(b), ...off(d), "#986744", 1);
		for (let k = 1; k < 7; k++)
			line(
				...[b[0] + (z * k) / 8, b[1] - (z * 0.47 * k) / 8],
				...[d[0] + (z * k) / 8, d[1] - (z * 0.47 * k) / 8],
				"rgba(221,147,84,.13)",
			);
		c.save();
		c.transform(1, ky, vx, 1, x, y);
		const m = desk ? 16 : 22,
			top = desk ? 19 : 29,
			bottom = desk ? 23 : 35;
		if (desk) {
			round(21, h - 2, 30, 12, 3, "#20232a", "#54606a");
			round(w - 50, h - 2, 30, 12, 3, "#20232a", "#54606a");
		}
		round(0, 0, w, h, 5, "#a36d45", "#e2ad73");
		c.save();
		c.beginPath();
		c.roundRect(1, 1, w - 2, h - 2, 5);
		c.clip();
		c.drawImage(wood, 0, 0, w, h);
		rect(
			0,
			0,
			w,
			h,
			linear(0, 0, w, h, [
				[0, "rgba(255,222,161,.44)"],
				[0.4, "rgba(252,186,110,.10)"],
				[1, "rgba(15,5,1,.53)"],
			]),
		);
		c.restore();
		round(3, 3, w - 6, h - 6, 4, null, "rgba(255,208,151,.4)");
		const sx = m + 7,
			sy = top + 7,
			sw = w - 2 * sx,
			sh = h - top - bottom - 14;
		round(m - 2, top - 2, w - (m - 2) * 2, h - top - bottom + 4, 4, "#2b1d19", "#d19a64");
		round(m + 1, top + 1, w - (m + 1) * 2, h - top - bottom - 2, 3, "#101217", "#23262c");
		const lights = screen.show(shown);
		c.save();
		c.beginPath();
		c.roundRect(sx, sy, sw, sh, 2);
		c.clip();
		rect(sx, sy, sw, sh, "#080f17");
		c.globalAlpha = 1 - fade;
		c.imageSmoothingEnabled = true;
		c.drawImage(lights, sx, sy, sw, sh);
		c.globalAlpha =
			(1 - fade) * (shown.game === "toronto-skyline" || shown.game === "montreal-canadiens" ? 0.12 : 0.035);
		c.globalCompositeOperation = "screen";
		c.drawImage(screen.pixels, sx, sy, sw, sh); // Enlarged, so it blurs into a soft glow.
		c.restore();
		c.save();
		c.beginPath();
		c.roundRect(sx, sy, sw, sh, 2);
		c.clip();
		rect(
			sx,
			sy,
			sw,
			sh,
			linear(sx, sy, sx + sw, sy + sh, [
				[0, "rgba(182,215,255,.20)"],
				[0.4, "rgba(123,172,210,.025)"],
				[1, "rgba(2,6,10,.29)"],
			]),
		);
		c.restore();
		round(sx, sy, sw, sh, 2, null, "#2b414b");
		line(m + 2, h - bottom + 1, w - m - 2, h - bottom + 1, "rgba(255,193,130,.38)");
		c.font = `700 ${desk ? 7 : 8}px "Instrument Sans", sans-serif`;
		c.letterSpacing = "1.6px";
		c.fillStyle = "#ead1af";
		c.fillText(desk ? "DESK" : "WALL", m, h - 10);
		oval(w - m, h - 13, 2, 2, "#aad5ac");
		c.restore();
		for (let q = 0; q < (desk ? 1 : 2); q++) {
			const dx = b[0] + z * 0.47 + vx * (h - 34 - q * 18),
				dy = b[1] - z * 0.24 + h - 34 - q * 18;
			oval(dx, dy, desk ? 2.5 : 2, desk ? 3.7 : 3.2, "#272830");
			oval(dx + 0.6, dy - 0.6, desk ? 1.45 : 1.1, desk ? 2.45 : 2.1, "#626871");
		}
	}

	/** The shadow under the desk frame. */
	function floorShadow(x, y, width) {
		c.save();
		c.translate(x, y);
		c.scale(1, 0.3);
		glow(0, 0, width, "rgba(1,5,8,.85)");
		c.restore();
	}

	function wallShadow({ x, y, w, h, shear }) {
		c.save();
		c.transform(1, shear, 0.035, 1, x, y);
		shadow("rgba(1,7,12,.69)", 26, 9, 12);
		round(0, 0, w, h, 6, "#a36d45");
		c.restore();
	}

	/** Where the screen, the knob and the oak are, whatever size the frame is drawn. */
	const wallSpots = (wall) => {
		const k = wall.h / 601;
		return [
			[76 * k, 370 * k],
			[wall.w + 40, 535 * k],
			[12 * k, 525 * k],
		].map((at) => scene.percent(spot(wall, ...at)));
	};

	/** Both frames, and the spots its numbers mark. */
	function together(time, sky) {
		scene.begin(c);
		const turn = (time / LOOP) * TAU;
		const pan = Math.sin(turn);
		const sway = (1 - Math.cos(turn)) / 2;
		const wall = {
			x: 651 + 16 * pan,
			y: 93 + 3 * sway,
			w: 305,
			h: 601,
			shear: -0.03 + 0.013 * pan,
			depth: 11 - 2 * sway,
		};
		const desk = {
			x: 1095 + 29 * pan,
			y: 294 - 7 * sway,
			w: 224,
			h: 449,
			shear: 0.047 - 0.022 * pan,
			depth: 13 + 2 * sway,
			desk: true,
		};

		wallShadow(wall);
		floorShadow(1220 + 29 * pan, 759, 200);
		cabinet(wall, screens[0], { ...playing(time + 0.7, WALL), sky });
		cabinet(desk, screens[1], playing(time + 0.34, DESK));
		return [...wallSpots(wall), scene.percent(spot(desk, 112, -28))];
	}

	/** Only the desk frame, so only its number has a spot. */
	function deskAlone(part) {
		scene.begin(c);
		const push = smooth(part);
		const [w, h] = [320 + 10 * push, 650 + 19 * push];
		const desk = { x: 838 - 6 * push, y: 767 - h, w, h, shear: 0.032, depth: 17, desk: true };
		floorShadow(993, 787, 250);
		cabinet(desk, screens[1], { game: "montreal-canadiens", at: 7, fade: 0 });
		return [null, null, null, scene.percent(spot(desk, w / 2, -28))];
	}

	function wallAlone(part, shown, color) {
		bareWall.begin(c);
		const push = smooth(part);
		const [w, h] = [372 + 12 * push, 753 + 12 * push];
		const wall = { x: 817 - 6 * push, y: 57 - 6 * push, w, h, shear: -0.026, depth: 13 };
		glow(1003, 380, 535, color);
		wallShadow(wall);
		cabinet(wall, screens[0], { ...shown, fade: 0 });
		return [...wallSpots(wall), null];
	}

	/** Draws a shot `into` seconds in, and gives the spots its numbers mark. */
	function play({ length, from, show, sky: held }, into) {
		const part = clamp(into / length);
		if (show === "montreal") return deskAlone(part);
		if (show === "toronto") {
			const at = clamp(into, 0, length - 0.001);
			const sky = sceneAt(at, SCENES.slice(0, 4), length / 4, 0.42, false);
			return wallAlone(part, { game: "toronto-skyline", at, sky }, "rgba(27,144,194,.15)");
		}
		if (show === "blocks") return wallAlone(part, playing(from + into + 0.7, WALL), "rgba(160,107,54,.15)");
		return together(from + into, held);
	}

	/** Lays one shot over another. The numbers follow whichever is clearer. */
	function fade(over, under, amount) {
		const above = over();
		outgoing.getContext("2d").drawImage(c.canvas, 0, 0);
		const below = under();
		c.save();
		c.setTransform(1, 0, 0, 1, 0, 0);
		c.globalAlpha = amount;
		c.drawImage(outgoing, 0, 0);
		c.restore();
		return amount > 0.5 ? above : below;
	}

	return {
		height: framing.height,
		/** `whole` keeps both frames in view, in place of the close-ups. */
		draw(context, seconds, whole) {
			if (c !== context) {
				c = context;
				({ linear, rect, round, path, line, oval, shadow, glow } = brush(c, framing.scale));
			}
			const time = (seconds * SPEED) % TOTAL;
			const { shot, into, before, after } = shotAt(time);
			if (whole) return together((shot.from ?? 0) + into, shot.from === undefined ? NIGHT : shot.sky);

			const now = () => play(shot, into);
			const left = shot.length - into;
			// Halfway through a fade, one shot ends and the next begins.
			if (before && (before.show || shot.show) && into < CUT / 2)
				return fade(() => play(before, before.length + into), now, 1 - smooth(0.5 + into / CUT));
			if (after && (after.show || shot.show) && left < CUT / 2)
				return fade(now, () => play(after, -left), 1 - smooth(0.5 - left / CUT));
			if (!after && left < RESTART) return fade(() => play(SHOTS[0], 0), now, smooth(1 - left / RESTART));
			return now();
		},
	};
}
