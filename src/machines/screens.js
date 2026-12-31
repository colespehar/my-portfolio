import { TAU } from "./brush.js";
import {
	blue,
	box,
	centered,
	ctx,
	drawOn,
	floor,
	footer,
	gold,
	header,
	ice,
	ink,
	mint,
	mix,
	mod,
	muted,
	outline,
	rose,
	text,
	tile,
	title,
	trace,
} from "./pixels.js";
import { SCENES, skyAt, skyTop, timeIn, toronto } from "./toronto.js";

function scoreboard(t) {
	const n = mod(t, 8),
		isGoal = n >= 2.5 && n < 4.6,
		final = n >= 6.3,
		score = n < 2.5 ? "2" : "3";
	header("HOCKEY", final ? "FINAL" : "P3", blue);
	const teams = [
		["CBJ", "4", blue, "#102a47", 22],
		["MTL", score, rose, "#351829", 71],
	];
	for (const [team, num, accent, fill, y] of teams) {
		tile(5, y, 54, 35, fill, accent);
		box(7, y + 4, 2, 27, accent);
		text(team, 13, y + 12, 2, accent);
		text(num, 42, y + 8, 4, ice);
	}
	box(5, 62, 54, 4, isGoal ? "#b73654" : "#1f3244");
	if (isGoal) centered("MTL GOAL", 116, 1, rose);
	else if (final) centered("FINAL 4-3", 116, 1, ice);
	else centered(n < 2.5 ? "04:49" : "01:48", 116, 1, gold);
}
const snakePath = [
	[2, 16],
	[3, 16],
	[4, 16],
	[5, 16],
	[6, 16],
	[7, 16],
	[8, 16],
	[8, 15],
	[8, 14],
	[8, 13],
	[7, 13],
	[6, 13],
	[5, 13],
	[4, 13],
	[3, 13],
	[3, 12],
	[3, 11],
	[3, 10],
	[4, 10],
	[5, 10],
	[6, 10],
	[7, 10],
	[8, 10],
	[8, 9],
	[8, 8],
	[7, 8],
	[6, 8],
	[5, 8],
	[4, 8],
	[3, 8],
	[2, 8],
	[2, 9],
	[2, 10],
	[2, 11],
	[2, 12],
	[2, 13],
	[2, 14],
	[2, 15],
];
function blocks(t) {
	const beat = mod(t, 8),
		settled = [
			{ x: 0, y: 12, c: 0 },
			{ x: 1, y: 12, c: 0 },
			{ x: 4, y: 12, c: 1 },
			{ x: 5, y: 12, c: 1 },
			{ x: 6, y: 12, c: 2 },
			{ x: 7, y: 12, c: 2 },
			{ x: 0, y: 11, c: 0 },
			{ x: 4, y: 11, c: 1 },
			{ x: 0, y: 10, c: 2 },
		];
	const pieces = [
		{
			x: 2,
			y: 11,
			c: 3,
			shape: [
				[0, 0],
				[1, 0],
				[0, 1],
				[1, 1],
			],
			start: 0,
			land: 2.15,
		},
		{
			x: 5,
			y: 11,
			c: 2,
			shape: [
				[0, 0],
				[0, 1],
				[1, 1],
			],
			start: 3.1,
			land: 5,
		},
		{
			x: 7,
			y: 10,
			c: 0,
			shape: [
				[0, 0],
				[0, 1],
				[0, 2],
			],
			start: 5.25,
			land: 7.45,
		},
	];
	const colors = [blue, "#79e0bc", "#ffb574", "#a996ff"];
	const cells = (p, y = p.y) => p.shape.map(([dx, dy]) => ({ x: p.x + dx, y: y + dy, c: p.c }));
	header("BLOCKS", beat < 2.7 ? "00" : "01", "#a996ff");
	box(8, 20, 48, 83, "#0e192a");
	for (let j = 0; j < 13; j++) for (let i = 0; i < 8; i++) box(9 + i * 6, 22 + j * 6, 1, 1, "#2d3c55");
	outline(7, 19, 50, 85, "#3a4a68");
	let stack = beat < 2.15 ? settled : [...settled, ...cells(pieces[0])];
	if (beat >= 2.7) stack = stack.filter((cell) => cell.y < 12).map((cell) => ({ ...cell, y: cell.y + 1 }));
	for (const p of pieces.slice(1)) if (beat >= p.land) stack.push(...cells(p));
	function paint({ x, y, c }, ghost = false) {
		const px = 9 + x * 6,
			py = 23 + y * 6;
		if (ghost) {
			outline(px, py, 5, 5, "#33465c");
			return;
		}
		tile(px, py, 5, 5, colors[c], "#ffffff72");
		box(px + 1, py + 4, 3, 1, "#131b3a64");
	}
	for (const cell of stack) paint(cell);
	const active = pieces.find((p) => beat >= p.start && beat < p.land);
	if (active) {
		const progress = (beat - active.start) / (active.land - active.start);
		const y = Math.max(0, floor(progress * (active.y + 1)));
		for (const cell of cells(active)) paint(cell, true);
		for (const cell of cells(active, y)) paint(cell);
	}
	if (beat >= 2.15 && beat < 2.7) {
		const phase = (beat - 2.15) / 0.55;
		box(9, 95, 46, 5, phase < 0.45 ? "#fff1c6" : "#f6b882");
		for (let i = 0; i < 9; i++) box(9 + i * 5, 94 - phase * 7, 1, 1, i % 2 ? "#ffbd70" : ice);
	}
	footer(beat >= 2.15 && beat < 3.1 ? "ROW CLEARED" : "COLUMN DROP", beat >= 2.15 && beat < 3.1 ? gold : muted);
}

function snake(t) {
	const cycle = mod(t, 8),
		tick = floor(cycle * 4.7);
	const foodAt = [6, 14, 24, 32];
	const eaten = foodAt.filter((index) => index <= tick).length;
	header("SNAKE", String(eaten).padStart(2, "0"), mint);
	outline(5, 19, 54, 86, "#36525d");
	box(6, 20, 52, 84, "#0c1924");
	const xy = ([x, y]) => [5 + x * 6 - 3, 20 + y * 5 - 1];
	for (let i = 1; i < 9; i++) for (let j = 1; j < 16; j++) box(5 + i * 6, 20 + j * 5, 1, 1, "#203849");
	const nextFood = foodAt.find((index) => index > tick);
	if (nextFood !== undefined) {
		const [x, y] = xy(snakePath[nextFood]);
		box(x, y - 1, 6, 6, "#604230");
		box(x + 1, y, 4, 4, gold);
		box(x + 2, y, 2, 1, ice);
	}
	for (let i = 4 + eaten; i >= 0; i--) {
		const [x, y] = xy(snakePath[mod(tick - i, snakePath.length)]);
		tile(x, y, 6, 5, i === 0 ? mint : i <= 3 ? "#30ad88" : "#226b61", i === 0 ? ice : "#62d0ad");
		if (i === 0) {
			box(x + 1, y + 2, 1, 1, "#0c3230");
			box(x + 4, y + 2, 1, 1, "#0c3230");
		}
	}
	if (eaten && cycle - foodAt[eaten - 1] / 4.7 < 0.27) {
		const [x, y] = xy(snakePath[foodAt[eaten - 1]]);
		for (const [dx, dy] of [
			[-2, 1],
			[7, 1],
			[2, -2],
			[2, 6],
		])
			box(x + dx, y + dy, 1, 1, gold);
	}
	footer("TRAIL RUN", mint);
}

// The ball is worked out once, so every loop plays the same rally.
const breakerStep = 1 / 120;
function recordBreaker() {
	const bricks = [];
	for (let row = 0; row < 4; row++)
		for (let col = 0; col < 5; col++) bricks.push({ x: 5 + col * 11, y: 25 + row * 7, row, hit: Infinity });
	const path = [];
	let x = 31,
		y = 90,
		vx = 25,
		vy = -54,
		paddle = 31,
		score = 0;
	for (let i = 0; i < 8 / breakerStep; i++) {
		const t = i * breakerStep,
			lastX = x,
			lastY = y;
		x += vx * breakerStep;
		y += vy * breakerStep;
		if (x < 6) {
			x = 12 - x;
			vx = Math.abs(vx);
		}
		if (x > 58) {
			x = 116 - x;
			vx = -Math.abs(vx);
		}
		if (y < 21) {
			y = 42 - y;
			vy = Math.abs(vy);
		}
		for (const brick of bricks) {
			if (brick.hit !== Infinity || x + 1 < brick.x || x - 1 > brick.x + 10 || y + 1 < brick.y || y - 1 > brick.y + 5)
				continue;
			brick.hit = t;
			score += 1;
			if (lastY <= brick.y - 1 || lastY >= brick.y + 6) {
				y = lastY;
				vy = -vy;
			} else {
				x = lastX;
				vx = -vx;
			}
			break;
		}
		let target = x;
		if (vy > 0) {
			const distance = (98 - y) / vy;
			const projection = mod(x - 6 + vx * distance, 104);
			target = 6 + Math.min(projection, 104 - projection);
		}
		const delta = Math.max(-1.1, Math.min(1.1, target - paddle));
		paddle = Math.max(14, Math.min(50, paddle + delta));
		if (y >= 98 && vy > 0) {
			y = 196 - y;
			vy = -Math.min(70, vy + 1.2);
			const positive = vx >= 0;
			vx = (positive ? 1 : -1) * Math.min(41, Math.abs(vx) + 3);
		}
		path.push({ x, y, paddle, score });
	}
	return { bricks, path };
}
const breakerRun = recordBreaker();
function breaker(t) {
	const time = mod(t, 8),
		frame = Math.min(breakerRun.path.length - 1, floor(time / breakerStep));
	const { x, y, paddle, score } = breakerRun.path[frame];
	const colors = ["#ee81be", "#c191fb", blue, "#63ddcb"];
	header("BREAKER", String(score).padStart(2, "0"), rose);
	outline(4, 19, 56, 86, "#32445d");
	box(5, 20, 54, 84, "#101929");
	for (const brick of breakerRun.bricks) {
		const { x, y, row, hit } = brick,
			age = time - hit;
		if (age < 0) {
			tile(x, y, 10, 5, colors[row], "#ffffff80");
			continue;
		}
		if (age < 0.32) {
			const r = age * 20;
			for (let i = 0; i < 5; i++)
				box(x + 5 + Math.cos((i * TAU) / 5) * r, y + 2 + Math.sin((i * TAU) / 5) * r, 1, 1, colors[row]);
		}
	}
	for (let i = 3; i > 0; i--) {
		const p = breakerRun.path[Math.max(0, frame - i * 6)];
		box(p.x, p.y, 2, 2, ["#304c69", "#586689", "#8ab1d0"][3 - i]);
	}
	box(x - 1, y - 1, 3, 3, ice);
	tile(paddle - 9, 100, 18, 4, mint, ice);
	footer("REBOUND", rose);
}

const cycleRoutes = [
	[
		[1, 11],
		[1, 5],
		[4, 5],
		[4, 2],
		[7, 2],
		[7, 6],
	],
	[
		[7, 11],
		[4, 11],
		[4, 8],
		[6, 8],
		[6, 5],
		[4, 5],
	],
];
function expandTrail(route) {
	const pts = [route[0]];
	for (let i = 1; i < route.length; i++) {
		const [x, y] = route[i - 1],
			[xx, yy] = route[i],
			steps = Math.abs(xx - x) + Math.abs(yy - y);
		for (let j = 1; j <= steps; j++) pts.push([mix(x, xx, j / steps), mix(y, yy, j / steps)]);
	}
	return pts;
}
const cycleTracks = cycleRoutes.map(expandTrail);
function cycles(t) {
	const beat = mod(t, 8),
		crashAt = (cycleTracks[1].length - 1) / 2.65,
		crashed = beat >= crashAt;
	header("CYCLES", crashed ? "END" : "02", blue);
	box(5, 21, 54, 83, "#101a2d");
	outline(4, 20, 56, 85, "#3b4c66");
	for (let x = 8; x <= 56; x += 6) box(x, 22, 1, 81, "#1f3551");
	for (let y = 24; y <= 102; y += 6) box(6, y, 52, 1, "#1f3551");
	const translate = ([x, y]) => [8 + x * 6, 24 + y * 6];
	cycleTracks.forEach((track, i) => {
		const rate = i ? 2.65 : 3.05,
			pos = Math.min(track.length - 1, Math.min(beat, crashAt) * rate),
			index = floor(pos);
		const a = track[index],
			b = track[Math.min(index + 1, track.length - 1)];
		const current = translate([mix(a[0], b[0], pos - index), mix(a[1], b[1], pos - index)]);
		const points = [...track.slice(0, index + 1).map(translate), current],
			color = i ? gold : blue;
		trace(points, i ? "#79563f" : "#274c7d", 3);
		trace(points, color, 1);
		box(current[0] - 1, current[1] - 1, 4, 4, i && crashed ? rose : ice);
	});
	if (crashed && beat < crashAt + 0.65) {
		const [x, y] = translate(cycleTracks[1].at(-1)),
			radius = 3 + (beat - crashAt) * 14;
		for (let i = 0; i < 11; i++)
			box(x + Math.cos((i * TAU) / 11) * radius, y + Math.sin((i * TAU) / 11) * radius, 1, 1, i % 2 ? gold : ice);
	}
	footer(crashed ? "TRAIL HIT" : "LIGHT TRAILS", crashed ? gold : blue);
}

const SCREENS = {
	"toronto-skyline": toronto,
	"montreal-canadiens": scoreboard,
	"falling-blocks": blocks,
	snake,
	"brick-breaker": breaker,
	"light-cycles": cycles,
};
/** Draws a screen as it is `t` seconds in. `scene` picks a Toronto. */
export function drawScreen(context, id, t, scene) {
	drawOn(context);
	box(0, 0, 64, 128, ink);
	SCREENS[id](t, scene);
}
let full;
/** The same at half the size, for the desk's 32 x 64 lights. */
export function drawSmall(context, id, t) {
	if (id === "montreal-canadiens") {
		drawOn(context);
		const n = mod(t, 8),
			goal = n >= 2.5 && n < 4.6,
			final = n >= 6.3;
		box(0, 0, 32, 64, ink);
		box(2, 3, 1, 5, blue);
		text("HOCKEY", 6, 3, 1, blue);
		for (const [name, score, accent, field, y] of [
			["CBJ", "4", blue, "#102a47", 11],
			["MTL", n < 2.5 ? "2" : "3", rose, "#351829", 35],
		]) {
			box(2, y, 28, 17, field);
			box(2, y, 28, 1, accent);
			box(3, y + 2, 1, 13, accent);
			text(name, 7, y + 6, 1, accent);
			text(score, 22, y + 4, 2, ice);
		}
		box(2, 31, 28, 2, goal ? rose : "#24374a");
		const status = goal ? "MTL GOAL" : final ? "FINAL" : "P3 " + (n < 2.5 ? "04:49" : "01:48");
		text(status, Math.floor((32 - (4 * status.length - 1)) / 2), 57, 1, goal ? rose : ice);
		return;
	}
	full ??= Object.assign(document.createElement("canvas"), { width: 64, height: 128 }).getContext("2d", {
		willReadFrequently: true,
	});
	drawScreen(full, id, t);
	const heading = title;
	drawOn(context);
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = "low";
	ctx.drawImage(full.canvas, 0, 0, 32, 64);
	// Words halve into smudges, so the title is written again and the rest left off.
	if (heading) {
		box(0, 0, 32, 7, ink);
		text(heading.name, floor((33 - 4 * heading.name.length) / 2), 1, 1, heading.accent);
		box(0, 53, 32, 11, ink);
	}
	if (id === "toronto-skyline") {
		const key = skyAt(t);
		box(0, 0, 32, 7, skyTop(key));
		text("TO", 2, 1, 1, ice);
		text(timeIn(key), 12, 1, 1, ice);
	}
}

/** For the page's list of screens, where Toronto goes through all its scenes. */
export const drawTile = (context, id, t) => drawScreen(context, id, t, SCENES[floor(t / 3) % SCENES.length]);
