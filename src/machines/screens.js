import { TAU } from "./brush.js";
import {
	title,
	blue,
	box,
	centered,
	ctx,
	disk,
	drawOn,
	floor,
	footer,
	gold,
	gradient,
	hash,
	header,
	ice,
	ink,
	lamp,
	line,
	mint,
	mix,
	mod,
	muted,
	outline,
	rose,
	text,
	tile,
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
function clockScreen(t) {
	gradient(0, 128, ["#0e1a32", "#142e46", "#10364a"]);
	box(5, 9, 2, 5, mint);
	text("TORONTO", 10, 9, 1, mint);
	box(5, 19, 54, 1, "#43647b");
	text("21", 7, 30, 7, ice);
	text("42", 7, 74, 7, mint);
	for (let i = 0; i < 18; i++) {
		const a = (i * TAU) / 18;
		box(57 + Math.cos(a) * 3, 69 + Math.sin(a) * 3, 1, 1, i <= floor(t * 3) % 18 ? mint : "#355666");
	}
	text("LOCAL TIME", 7, 117, 1, muted);
}
function tiles(t) {
	const layouts = [
		[2, 0, 4, 0, 0, 8, 16, 0, 2, 4, 32, 64, 0, 16, 64, 128],
		[0, 0, 2, 4, 0, 0, 8, 16, 2, 4, 32, 64, 0, 16, 64, 128],
		[0, 0, 0, 4, 0, 2, 8, 16, 0, 2, 32, 64, 0, 16, 64, 128],
		[0, 0, 0, 4, 0, 0, 8, 16, 0, 4, 32, 64, 0, 16, 64, 128],
	];
	const state = floor(t / 0.85) % layouts.length;
	header("TILES", String(380 + state * 8), gold);
	const palette = {
		2: "#303d50",
		4: "#354f62",
		8: "#397480",
		16: "#3b9292",
		32: "#65aa9a",
		64: "#9cc5a0",
		128: "#f6c485",
	};
	layouts[state].forEach((num, i) => {
		const x = 5 + (i % 4) * 14,
			y = 33 + floor(i / 4) * 16,
			fill = palette[num] || "#152537";
		tile(x, y, 12, 12, fill, palette[num] ? "#ffffff36" : "#22364a");
		if (num) {
			const s = String(num);
			text(s, x + floor((12 - (4 * s.length - 1)) / 2), y + 4, 1, num >= 32 ? "#0c2231" : ice);
		}
	});
	footer("MERGE 128", gold);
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
function snake(t) {
	header("SNAKE", "08", mint);
	const x = 5,
		y = 19;
	outline(x, y, 54, 88, "#2c4550");
	for (let i = 1; i < 9; i++) for (let j = 1; j < 16; j++) box(x + i * 6, y + j * 5, 1, 1, "#243542");
	const head = floor(t * 7) % snakePath.length;
	for (let n = 8; n >= 0; n--) {
		const [i, j] = snakePath[mod(head - n, snakePath.length)];
		box(x + i * 6 - 4, y + j * 5 - 1, 6, 5, n === 0 ? ice : n < 4 ? mint : "#2b8a76");
	}
	const [fx, fy] = snakePath[mod(head + 9, snakePath.length)];
	lamp(x + fx * 6 - 2, y + fy * 5, rose);
	footer("TRAIL RUN");
}
function blocks(t) {
	header("BLOCKS", "06", blue);
	outline(11, 19, 42, 86, "#2f4257");
	const shapes = [
		[3, 3, 0, 1, 2, 3],
		[1, 3, 3, 2, 2, 4],
		[1, 2, 1, 2, 0, 3],
	];
	const palette = [blue, mint, gold, rose];
	const grid = (i, j, k) => tile(13 + i * 8, 22 + j * 8, 7, 7, palette[k], "#ffffff50");
	for (let row = 0; row < 3; row++)
		for (let col = 0; col < 5; col++) if ((row + col * 2) % 7 !== 1) grid(col, 9 - row, (row + col) % 4);
	const beat = floor(t / 1.4) % 3,
		y = floor(mod(t, 1.4) * 4.4),
		shape = shapes[beat];
	for (let i = 0; i < shape.length; i += 2) grid(shape[i], shape[i + 1] + y - 1, beat);
	footer("COLUMN DROP");
}
function lane(t) {
	header("CROSS", "04", gold);
	for (let i = 0; i < 5; i++) {
		const y = 24 + i * 16,
			x = 5 + mod(t * (i % 2 ? -19 : 19) + i * 11, 44);
		box(5, y, 54, 12, i % 2 ? "#162e42" : "#203942");
		for (let j = 8; j < 55; j += 8) box(j, y + 6, 3, 1, "#4c606c");
		tile(x, y + 3, 10, 6, i % 2 ? gold : blue, "#f4ebcd");
		box(x + 3, y + 4, 3, 3, "#203749");
	}
	const y = 101 - floor(mod(t, 3) * 2.5) * 11;
	box(30, y, 5, 6, mint);
	box(31, y - 2, 3, 2, ice);
	box(28, y + 2, 9, 1, mint);
	footer("CROSSING");
}
function breaker(t) {
	header("BREAKER", "03", rose);
	const phase = floor(t * 2),
		y = 31 + Math.abs(Math.sin(t * 2.3)) * 61,
		x = 32 + Math.sin(t * 3.1) * 23;
	for (let row = 0; row < 4; row++)
		for (let col = 0; col < 5; col++) {
			if ((row * 5 + col + phase) % 13 < 2) continue;
			tile(5 + col * 11, 24 + row * 8, 10, 6, [rose, "#ce73bb", "#8d88e0", blue][row], "#ffffff60");
		}
	for (let i = 3; i > 0; i--) box(x - i * Math.cos(t * 3.1) * 3, y - i * Math.sin(t * 2.3) * 2, 1, 1, "#486777");
	box(x, y, 3, 3, ice);
	tile(23 + Math.sin(t * 3.1) * 15, 100, 18, 4, mint, ice);
	footer("REBOUND");
}
function rally(t) {
	header("RALLY", "07", ice);
	outline(7, 20, 50, 85, "#365166");
	for (let x = 10; x < 55; x += 5) box(x, 62, 2, 1, "#3b5363");
	const dx = 32 + Math.sin(t * 1.9) * 17,
		dy = 63 + Math.sin(t * 2.7) * 34;
	tile(21 + Math.sin(t * 1.9 + 0.4) * 12, 25, 16, 3, blue, ice);
	tile(21 + Math.sin(t * 1.9 - 0.6) * 12, 97, 16, 3, mint, ice);
	box(dx, dy, 3, 3, ice);
	box(dx - 2, dy + 3, 1, 1, muted);
	footer("PADDLE RALLY");
}
function cycles(t) {
	header("CYCLES", "02", blue);
	for (let x = 5; x < 60; x += 6) box(x, 21, 1, 85, "#1b2d46");
	for (let y = 21; y < 106; y += 6) box(5, y, 55, 1, "#1b2d46");
	const trails = [
		[
			[11, 93],
			[11, 56],
			[23, 56],
			[23, 38],
			[47, 38],
			[47, 26],
		],
		[
			[53, 81],
			[35, 81],
			[35, 93],
			[23, 93],
			[23, 69],
			[47, 69],
			[47, 52],
			[53, 52],
		],
	];
	trails.forEach((trail, index) => {
		const p = mod(t * 0.85 + index * 0.44, 1) * (trail.length - 1),
			i = floor(p),
			f = p - i;
		const end = [mix(trail[i][0], trail[i + 1][0], f), mix(trail[i][1], trail[i + 1][1], f)];
		trace([...trail.slice(0, i + 1), end], index ? rose : blue, 2);
		box(end[0] - 1, end[1] - 1, 4, 3, ice);
	});
	footer("LIGHT TRAILS");
}
function maze(t) {
	header("MAZE", "01", mint);
	const colors = ["#264452", "#3a6271"];
	outline(5, 20, 54, 85, colors[0]);
	const walls = [
		[
			[11, 26],
			[51, 26],
			[51, 47],
			[40, 47],
		],
		[
			[11, 33],
			[11, 54],
			[29, 54],
			[29, 46],
			[20, 46],
			[20, 34],
			[42, 34],
			[42, 39],
		],
		[
			[6, 63],
			[19, 63],
			[19, 78],
			[31, 78],
			[31, 93],
			[13, 93],
		],
		[
			[36, 53],
			[36, 68],
			[49, 68],
			[49, 59],
			[57, 59],
		],
		[
			[24, 63],
			[29, 63],
			[29, 72],
		],
		[
			[39, 76],
			[53, 76],
			[53, 96],
			[39, 96],
			[39, 86],
			[46, 86],
		],
		[
			[13, 70],
			[13, 85],
			[24, 85],
		],
	];
	walls.forEach((p, i) => trace(p, colors[i % 2], 2));
	const p = [
		[7, 29],
		[15, 29],
		[15, 58],
		[33, 58],
		[33, 42],
		[47, 42],
		[47, 52],
		[42, 52],
		[42, 63],
		[55, 63],
		[55, 101],
	];
	const q = mod(t * 0.22, 1) * (p.length - 1),
		i = floor(q),
		end = [mix(p[i][0], p[i + 1][0], q - i), mix(p[i][1], p[i + 1][1], q - i)];
	trace([...p.slice(0, i + 1), end], "#2d7e71", 1);
	box(end[0] - 1, end[1] - 1, 3, 3, mint);
	lamp(54, 100, gold);
	footer("PATHFINDER");
}
function shooter(t) {
	header("ORBIT", "12", blue);
	for (let i = 0; i < 26; i++)
		box(5 + hash(i) * 54, 20 + mod(hash(i, 8) * 86 + t * (3 + (i % 4)), 86), 1, 1, i % 6 ? "#2d4158" : "#8298bb");
	for (let row = 0; row < 3; row++)
		for (let col = 0; col < 4; col++) {
			if ((floor(t * 2) + row * 4 + col) % 11 < 2) continue;
			const x = 13 + col * 11 + Math.sin(t * 2 + row) * 3,
				y = 34 + row * 10;
			box(x + 1, y, 4, 4, row % 2 ? blue : "#ad83f2");
			box(x, y + 2, 6, 1, row % 2 ? blue : "#ad83f2");
			box(x + 2, y + 1, 2, 1, ice);
		}
	const x = 31 + Math.sin(t * 2.7) * 17;
	box(x, 89, 2, 2, ice);
	box(x - 1, 91, 4, 3, mint);
	box(x - 3, 94, 8, 3, mint);
	box(x - 4, 96, 10, 1, "#318b87");
	box(x, 98, 2, 2, gold);
	box(x, 89 - mod(t * 59, 41), 2, 4, gold);
	footer("ORBIT PATROL");
}
const lifeSeed = [
	[0, 1],
	[1, 2],
	[2, 0],
	[2, 1],
	[2, 2],
];
function life(t) {
	header("LIFE", "01", mint);
	const n = floor(t * 5),
		x = 4,
		y = 23;
	for (let i = 0; i < 14; i++) for (let j = 0; j < 20; j++) box(x + i * 4 + 1, y + j * 4 + 1, 1, 1, "#203746");
	for (let s = 0; s < 4; s++) {
		let points = new Set(lifeSeed.map(([a, b]) => a + "," + b));
		for (let k = 0; k < n % 4; k++) {
			const candidates = new Map();
			for (const pair of points) {
				const [px, py] = pair.split(",").map(Number);
				for (let dx = -1; dx <= 1; dx++)
					for (let dy = -1; dy <= 1; dy++)
						if (dx || dy) {
							const key = px + dx + "," + (py + dy);
							candidates.set(key, (candidates.get(key) || 0) + 1);
						}
			}
			points = new Set([...candidates].filter(([p, v]) => v === 3 || (v === 2 && points.has(p))).map(([p]) => p));
		}
		for (const p of points) {
			const [px, py] = p.split(",").map(Number);
			const ix = mod(px + 2 + s * 7 + floor(n / 4), 14),
				iy = mod(py + 1 + s * 4 + floor(n / 4), 20);
			box(x + ix * 4, y + iy * 4, 3, 3, [mint, "#579f91", blue, "#5bd6c5"][s]);
		}
	}
	footer("GEN " + String(n % 100).padStart(2, "0"));
}
const lavaColors = ["#130f25", "#1d1432", "#331d45", "#59284f", "#8b3756", "#c54e58", "#f07860", "#ffae73", "#ffd38c"];
function lava(t) {
	for (let y = 0; y < 128; y++) {
		// Neighbours of one colour are drawn together.
		let from = 0;
		let colour;
		for (let x = 0; x < 64; x++) {
			const a = Math.sin(x * 0.126 + Math.sin(y * 0.055 + t) * 1.85 + t * 0.57);
			const b = Math.cos(y * 0.108 + Math.cos(x * 0.105 + t * 0.38) * 2.1 - t * 0.65);
			const d = Math.sin((x + y) * 0.08 - t * 0.38);
			const v = (a * 0.85 + b + d * 0.36 + 2.21) / 4.42;
			const next = lavaColors[Math.min(8, Math.max(0, floor(v * 9)))];
			if (next === colour) continue;
			if (x) box(from, y, x - from, 1, colour);
			from = x;
			colour = next;
		}
		box(from, y, 64 - from, 1, colour);
	}
}
function rain(t) {
	gradient(0, 128, ["#0d1730", "#214461", "#1a4456", "#131e2e"]);
	for (let i = 0; i < 16; i++) {
		const x = hash(i, 9) * 67,
			y = 55 + hash(i, 8) * 44;
		box(x, y, 4 + hash(i) * 5, 128 - y, "#152838");
		for (let j = 0; j < 4; j++)
			if (hash(i, j) > 0.6) box(x + 1 + (j % 2) * 3, y + 5 + j * 6, 1, 2, i % 3 ? "#78a8ae" : "#d9a074");
	}
	const droplets = 58;
	for (let i = 0; i < droplets; i++) {
		const depth = hash(i, 9),
			y = mod(hash(i, 71) * 132 + t * (23 + depth * 45), 132) - 4;
		const x = mod(hash(i, 13) * 69 - y * 0.15, 69) - 3;
		line(x, y, x - 1, y + 3 + depth * 5, i % 6 ? "#93cde17a" : "#b6ebe6", depth > 0.79 ? 2 : 1);
	}
	for (let i = 0; i < 10; i++) {
		const q = mod(t * 0.8 + hash(i, 38), 1),
			y = 102 + hash(i, 30) * 26,
			x = hash(i, 82) * 64,
			r = q * 6;
		box(x - r, y, r * 2, 1, q < 0.6 ? "#447f94" : "#28495f");
	}
}
function hourglass(t) {
	t = mod(t, 8);
	header("TIMER", "00:" + String(Math.max(0, Math.ceil(8 - t))).padStart(2, "0"), gold);
	const progress = mod(t / 8, 1);
	tile(11, 28, 42, 5, "#4f453d", gold);
	tile(11, 93, 42, 5, "#4f453d", gold);
	trace(
		[
			[15, 34],
			[22, 48],
			[31, 60],
			[21, 74],
			[15, 92],
		],
		"#88a7ac",
	);
	trace(
		[
			[48, 34],
			[41, 48],
			[32, 60],
			[42, 74],
			[48, 92],
		],
		"#88a7ac",
	);
	for (let row = 0; row < 19; row++) {
		const y = 38 + row,
			width = 14 - floor(row * 0.69);
		if (row > progress * 17) box(32 - width, y, width * 2, 1, row % 4 ? "#d17d55" : gold);
	}
	for (let row = 0; row < 17; row++) {
		const y = 91 - row,
			width = Math.min(14 - floor(row * 0.28), floor(progress * 19 - row));
		if (width > 0) box(32 - width, y, width * 2, 1, row % 4 ? "#d17d55" : gold);
	}
	box(31, 60 + mod(t * 34, 17), 1, 3, ice);
	footer("SAND TIMER", gold);
}
function jersey(t) {
	header("RINK", "PROFILE", blue);
	const y = 34 + Math.round(Math.sin((t * TAU) / 4) * 1.5);
	const left = [
		[27, y],
		[19, y + 2],
		[10, y + 11],
		[16, y + 22],
		[22, y + 18],
		[22, y + 44],
	];
	const right = left.map(([x, y]) => [63 - x, y]);
	const pts = [...left, ...right.reverse()];
	ctx.beginPath();
	pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
	ctx.closePath();
	ctx.fillStyle = "#192f55";
	ctx.fill();
	trace([...pts, pts[0]], blue);
	box(23, y + 30, 18, 2, rose);
	box(23, y + 33, 18, 2, "#d8e5e6");
	box(27, y, 10, 2, rose);
	text("13", 25, y + 13, 2, ice);
	centered("PLAYER 13", 88, 1, ice);
	footer("FORWARD", rose);
}
function team(t) {
	header("TEAM", "STUDIO", mint);
	const accents = [blue, mint, gold];
	for (let i = 0; i < 3; i++) {
		const y = 24 + i * 23,
			x = 7,
			tone = accents[i];
		tile(x, y, 50, 18, "#14263a", "#30485d");
		box(x + 2, y + 3, 10, 12, "#203a50");
		disk(x + 7, y + 7, 2, tone);
		box(x + 4, y + 10, 6, 3, tone);
		text(["DESIGN", "BUILD", "TEST"][i], x + 16, y + 6, 1, ice);
		if (floor(t * 1.4) % 3 === i) lamp(x + 45, y + 13, tone);
	}
	footer("DEV SQUAD", mint);
}
function picture(t) {
	const n = floor(t / 2) % 3,
		q = mod(t, 2);
	header("FRAMES", "0" + (n + 1), [mint, rose, blue][n]);
	box(5, 24, 54, 72, "#15293a");
	ctx.save();
	ctx.beginPath();
	ctx.rect(7, 26, 50, 68);
	ctx.clip();
	if (n === 0) {
		gradient(26, 94, ["#17316a", "#9274a1", "#f7a877"]);
		disk(44, 44, 8, "#ffe4ad");
		for (let x = 6; x < 58; x++) {
			const y = 66 + Math.sin(x * 0.15) * 8 + Math.sin(x * 0.31) * 5;
			box(x, y, 1, 96 - y, "#25345b");
			box(x, y + 13 + Math.cos(x * 0.12) * 3, 1, 32, "#132c43");
		}
	} else if (n === 1) {
		gradient(26, 94, ["#17283e", "#173a53", "#225b63"]);
		for (let k = 9; k >= 0; k--) {
			const x = 32 + Math.sin(t * 1.1 + k * 0.22) * 7,
				y = 60,
				d = 4 + k * 3;
			trace(
				[
					[x, y - d],
					[x + d, y],
					[x, y + d],
					[x - d, y],
					[x, y - d],
				],
				["#508c93", "#f1c37b", "#d7877f"][k % 3],
				1,
			);
		}
	} else {
		gradient(26, 94, ["#2c1f47", "#6d3f68", "#c47079"]);
		for (let i = 0; i < 10; i++) {
			const x = 9 + hash(i, 3) * 44,
				y = 32 + hash(i, 4) * 55;
			disk(x, y, 2 + floor(hash(i, 5) * 5), i % 3 ? "#794e78" : "#edab90");
		}
		trace(
			[
				[9, 86],
				[17, 78],
				[24, 82],
				[33, 71],
				[44, 80],
				[57, 70],
			],
			"#25223f",
			2,
		);
	}
	ctx.restore();
	box(6, 101, 52, 1, "#344658");
	box(6, 101, (52 * q) / 2, 1, [mint, rose, blue][n]);
	footer("PICTURE LOOP");
}
const SCREENS = {
	"toronto-skyline": toronto,
	"montreal-canadiens": scoreboard,
	clock: clockScreen,
	"number-tiles": tiles,
	snake: snake,
	"falling-blocks": blocks,
	"lane-crosser": lane,
	"brick-breaker": breaker,
	"paddle-rally": rally,
	"light-cycles": cycles,
	maze: maze,
	"space-shooter": shooter,
	"game-of-life": life,
	lava: lava,
	rain: rain,
	hourglass: hourglass,
	"hockey-card": jersey,
	"team-card": team,
	pictures: picture,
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
