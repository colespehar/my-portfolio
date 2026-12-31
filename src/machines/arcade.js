import blocks from "../assets/projects/moving-blocks.png";
import cross from "../assets/projects/moving-cross.png";
import hockey from "../assets/projects/moving-hockey.png";
import lava from "../assets/projects/moving-lava.png";
import pong from "../assets/projects/moving-pong.png";
import shooter from "../assets/projects/moving-shooter.png";
import snake from "../assets/projects/moving-snake.png";
import tiles from "../assets/projects/moving-tiles.png";
import { drawFrame, isReady, load } from "../utils/recording.js";
import { brush, fit, makeCanvas, makeWood, TAU, view } from "./brush.js";
import { drawCanadiens } from "./canadiens.js";
import { drawToronto, SCENES } from "./toronto.js";

const LOOP = 40; // Seconds before both frames are back where they started.
const SPEED = 1.25;
const FRAMES_EACH = 80;
const FADE = 0.25;

// Each frame's turn-taking: a recording, or "toronto" or "canadiens".
const WALL = ["toronto", tiles, lava, blocks, hockey];
const DESK = ["canadiens", snake, pong, "toronto", cross, shooter];

const FRAMING = { height: 1200, scale: 1.45, centre: [1012, 432] };

/** Which game is on `time` seconds in, and how far through it is. */
function playing(time, games) {
	const slot = LOOP / games.length;
	const within = time % slot;
	return {
		game: games[Math.floor((time % LOOP) / slot)],
		frame: Math.floor((FRAMES_EACH * within) / slot),
		fade: 0.82 * Math.max(0, 1 - Math.min(within, slot - within) / FADE),
	};
}

/** An LED panel, redrawn only when its picture changes. */
function makeScreen(desk, sheets) {
	const pixels = makeCanvas(64, 128);
	const lit = makeCanvas(384, 768);
	const city = desk ? makeCanvas(32, 64) : makeCanvas(64, 128);
	const p = pixels.getContext("2d");
	const l = lit.getContext("2d");
	const cityContext = city.getContext("2d", { willReadFrequently: true });
	p.imageSmoothingEnabled = l.imageSmoothingEnabled = false;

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
		show({ game, frame }) {
			if (last === game + frame) return lit;
			last = game + frame;
			if (game === "toronto") {
				drawToronto(cityContext, city.width, city.height, frame / 10, SCENES[Math.floor(frame / 20) % 4]);
				p.drawImage(city, 0, 0, 64, 128);
			} else if (game === "canadiens") {
				drawCanadiens(p, frame);
			} else {
				drawFrame(p, sheets.get(game), frame);
			}
			l.globalAlpha = 1;
			l.drawImage(pixels, 0, 0, 384, 768);
			l.globalAlpha = 0.7;
			l.fillStyle = grid;
			l.fillRect(0, 0, 384, 768);
			return lit;
		},
	};
}

function background(c, { linear, rect, glow, path, line, speckle }) {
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
	// Where the wall meets the shelf.
	path(
		[
			[-400, 776],
			[2000, 632],
			[2000, 1200],
			[-400, 1200],
		],
		linear(0, 699, 120, 900, [
			[0, "#1c2b34"],
			[1, "#0a1119"],
		]),
	);
	line(-400, 776, 2000, 632, "#293940", 1);
	speckle(...all, 0.24);
	glow(975, 330, 460, "rgba(27,144,194,.11)");
}

const lean = (desk) => (desk ? -0.028 : 0.035);

/** A spot on the front of a cabinet, `across` and `down` from its top left. */
const spot = ({ x, y, shear, desk }, across, down) => [x + across + lean(desk) * down, y + shear * across + down];

/** The wall and desk arcades side by side, taking turns through their games. */
export function makeArcade(width) {
	const framing = fit(FRAMING, width);
	const recordings = [...WALL, ...DESK].filter((game) => game !== "toronto" && game !== "canadiens");
	const sheets = new Map(recordings.map((src) => [src, load(src)]));
	const screens = [makeScreen(false, sheets), makeScreen(true, sheets)];
	const wood = makeWood();
	const scene = view(framing, background);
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
		c.globalAlpha = (1 - fade) * 0.12;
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

	return {
		height: framing.height,
		ready: () => [...sheets.values()].every(isReady),
		draw(context, seconds) {
			if (c !== context) {
				c = context;
				({ linear, rect, round, path, line, oval, shadow, glow } = brush(c, framing.scale));
			}
			const time = (seconds * SPEED) % LOOP;
			const turn = (time / LOOP) * TAU;
			const pan = Math.sin(turn);
			const sway = (1 - Math.cos(turn)) / 2;
			const wall = {
				x: 687 + 18 * pan,
				y: 103 + 3 * sway,
				w: 279,
				h: 550,
				shear: -0.03 + 0.013 * pan,
				depth: 11 - 2 * sway,
			};
			const desk = {
				x: 1111 + 36 * pan,
				y: 390 - 8 * sway,
				w: 172,
				h: 351,
				shear: 0.047 - 0.022 * pan,
				depth: 13 + 2 * sway,
				desk: true,
			};

			scene.begin(c);
			// The wall frame's shadow, then the one under the desk frame.
			c.save();
			c.transform(1, wall.shear, 0.035, 1, wall.x, wall.y);
			shadow("rgba(1,7,12,.69)", 26, 9, 12);
			round(0, 0, wall.w, wall.h, 6, "#a36d45");
			c.restore();
			c.save();
			c.translate(1247 + 36 * pan, 753);
			c.scale(1, 0.32);
			glow(0, 0, 160, "rgba(1,5,8,.85)");
			c.restore();

			cabinet(wall, screens[0], playing(time + 1, WALL));
			cabinet(desk, screens[1], playing(time + 4.2, DESK));
			return [spot(wall, 70, 330), spot(wall, wall.w + 40, 490), spot(wall, 12, 480), spot(desk, 86, 9)].map(
				scene.percent,
			);
		},
	};
}
