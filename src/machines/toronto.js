import { makeCanvas } from "./brush.js";
import { clamp, glyph, smooth } from "./pixels.js";

// Where everything sits, for each screen size.
const PLANS = {
	"64x128": {
		sea: 95,
		tx: 26,
		tip: 20,
		pod: 46,
		base: 88,
		dome: [12, 79, 11, 9],
		sun: [52, 65, 10],
		moon: [49, 24, 7],
		back: [
			[0, 67, 6],
			[6, 63, 6],
			[12, 71, 4],
			[16, 66, 5],
			[21, 74, 10],
			[30, 62, 4],
			[34, 55, 5],
			[41, 62, 5],
			[46, 52, 6],
			[54, 60, 8],
			[60, 47, 4],
		],
		front: [
			[-2, 60, 7, 1],
			[5, 72, 5, 2],
			[12, 67, 6, 3],
			[18, 73, 4, 0],
			[30, 71, 6, 2],
			[35, 58, 6, 0],
			[40, 49, 7, 1],
			[47, 65, 7, 3],
			[53, 56, 6, 2],
			[59, 69, 6, 0],
		],
		near: [
			[0, 87, 5],
			[20, 86, 6],
			[27, 82, 5],
			[32, 76, 6],
			[38, 84, 8],
			[46, 75, 5],
			[51, 79, 8],
			[59, 81, 5],
		],
	},
	"32x64": {
		sea: 48,
		tx: 12,
		tip: 10,
		pod: 23,
		base: 45,
		dome: [5, 40, 5, 5],
		sun: [25, 32, 5],
		moon: [25, 11, 3],
		back: [
			[0, 32, 5],
			[5, 35, 4],
			[8, 30, 2],
			[14, 32, 4],
			[17, 27, 6],
			[22, 31, 6],
			[28, 24, 4],
		],
		front: [
			[0, 29, 3, 1],
			[4, 34, 3, 2],
			[7, 32, 3, 0],
			[15, 34, 3, 3],
			[18, 28, 3, 0],
			[21, 24, 4, 1],
			[25, 32, 3, 2],
			[28, 28, 4, 3],
		],
		near: [
			[9, 44, 4],
			[14, 41, 5],
			[19, 38, 3],
			[23, 42, 4],
			[28, 39, 4],
		],
	},
};

// Night, sunrise, day, sunset.
const COLORS = [
	"070b23 101943 242e69 63448a ee917c 0c1433 07142a 102c52 354673 111932 070d23 fbc477",
	"222456 655093 cf78a3 ffa471 ffe496 29345a 192444 a16685 dd8990 52375e 291f42 ffd486",
	"1554aa 318bd9 68c5ef afe7f4 f4f1da 235279 133d64 64b2c9 aacfd9 497fa2 244c6e b6eafe",
	"190f42 512563 b94778 fe744f ffca69 251338 160f2d 7b3150 ba5363 461c43 1c1436 ffb251",
].map((row) => row.split(" ").map((color) => `#${color}`));

// A sky (1 to 4, as above) with weather or an occasion.
export const SCENES = [
	{ label: "Night", sky: 1 },
	{ label: "Sunrise", sky: 2 },
	{ label: "Day", sky: 3 },
	{ label: "Sunset", sky: 4 },
	{ label: "Cloud", sky: 3, weather: "Cloud" },
	{ label: "Rain", sky: 4, weather: "Rain" },
	{ label: "Snow", sky: 1, weather: "Snow" },
	{ label: "Fog", sky: 2, weather: "Fog" },
	{ label: "Storm", sky: 1, weather: "Storm" },
	{ label: "Canada Day", sky: 1, event: "Canada Day" },
	{ label: "Halloween", sky: 1, event: "Halloween" },
	{ label: "December", sky: 1, event: "December" },
	{ label: "New Year", sky: 1, event: "New Year" },
	{ label: "Habs night", sky: 1, event: "Habs night" },
];
/** The city from the lake. `t` is in seconds. */
function drawScene(g, W, H, t, variant, clock) {
	const { sky: a, weather: we = "", event: ev = "" } = variant;
	const M = Math,
		I = Math.floor,
		red = "#ff3147",
		gold = "#ffbd4a",
		white = "#fff5df";
	const pal = [red, "#479eff", gold, "#68ffd6", "#d691ff", "#ff8140", "#85ee58"];
	const snow = we === "Snow" || ev === "December",
		rain = we === "Rain" || we === "Storm";
	const p = PLANS[W + "x" + H],
		{
			sea: Y,
			tx: X,
			tip: A,
			pod: P,
			base: E,
			dome: [dx, dy, rx, ry],
		} = p,
		big = W === 64;
	function box(x, y, w, h, color) {
		g.fillStyle = color;
		g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
	}
	function dot(x, y, color) {
		box(x, y, 1, 1, color);
	}
	function line(x, y, x2, y2, color) {
		const n = Math.ceil(Math.max(Math.abs(x - x2), Math.abs(y - y2), 1));
		for (let k = 0; k <= n; k++) dot(x + ((x2 - x) * k) / n, y + ((y2 - y) * k) / n, color);
	}
	function fireworks() {
		for (let i = 0; i < 3; i++) {
			const phase = (t * 0.95 + i * 0.43) % 1.25,
				x = W * (0.2 + i * 0.3),
				y = H * (0.17 + (i % 2) * 0.12);
			if (phase < 0.36) {
				dot(x, y + (0.36 - phase) * H * 0.45, white);
				continue;
			}
			for (let j = 0; j < 12; j++) {
				const angle = (j * Math.PI) / 6,
					r = (phase - 0.36) * W * 0.21;
				dot(x + Math.cos(angle) * r, y + Math.sin(angle) * r, pal[(i + j) % pal.length]);
			}
		}
	}
	let night = a === 1,
		day = a === 3,
		east = a === 2,
		light = east || day,
		co = COLORS[a - 1],
		hash = (x, y) => {
			let u = M.sin(x * 84.472 + y * 13.193) * 12583;
			return u - I(u);
		};
	function disk(x, y, r, c) {
		for (let j = -r; j <= r; j++) {
			let l = I(M.sqrt(r * r - j * j));
			box(x - l, y + j, 2 * l + 1, 1, c);
		}
	}
	function grad(yy, end, cs) {
		let f = g.createLinearGradient(0, yy, 0, end);
		cs.forEach((c, i) => f.addColorStop(i / (cs.length - 1), c));
		g.fillStyle = f;
		g.fillRect(0, yy, W, end - yy);
	}
	grad(0, Y, co.slice(0, 5));
	let [sx, sy, sr] = night ? p.moon : p.sun;
	if (a === 4) sx = W - sx - 1;
	if (day) {
		sy = I(Y * 0.24);
		sr = I(sr * 0.65);
	}
	if (!day && !night) sy += I(M.sin(t * 0.042) * sr * (east ? -1 : 1));
	if (night || east)
		for (let i = 0; i < (W * Y) / 97; i++) {
			let x = I(hash(i, 45) * W),
				y = I(hash(7, i) * Y * 0.67);
			if (y < 8 || M.abs(x - X) < 2 || (east && y > Y * 0.25)) continue;
			dot(x, y, hash(i, 3) > 0.8 && M.sin(t + i) > 0.15 ? "#f9edcc" : "#827fc1");
		}
	for (let i = 4; i > 0; i--) disk(sx, sy, sr + i * 2, night ? "#83cfff09" : "#ffe79811");
	disk(sx, sy, sr, night ? "#f2e8bc" : "#fff3b5");
	if (night) disk(sx + I(sr * 0.64), sy - I(sr * 0.56), sr, "#192454");
	for (let i = 0; i < (night ? 4 : 13); i++) {
		let y = I(Y * (0.13 + 0.47 * hash(i, 67))),
			x = I(((W * hash(i, 23) + t * 0.22) % (W * 1.5)) - W * 0.25),
			w = I(W * (0.09 + 0.24 * hash(i, 12)));
		if (y > A - 11 && y < A - 2) continue; // Behind the clock, a cloud hides it.
		let c = night ? "#423b763b" : day ? "#fffcefb0" : east ? "#ffc2a8ac" : "#ff997d99";
		box(x, y, w, 1, c);
		box(x + w * 0.27, y - 1, w * 0.42, big ? 2 : 1, c);
		if (big) box(x - 3, y + 2, w * 0.45, 1, c);
	}
	if (rain || we === "Cloud" || we === "Fog") {
		box(0, 0, W, Y, "#14244369");
		for (let i = 0; i < 24; i++) disk(I(hash(i, 7) * W), I(hash(i, 2) * Y * 0.29), I(Y * 0.13), "#48517245");
	}
	if (we === "Storm") box(0, 0, W, Y, "rgba(208,201,255," + 0.22 * M.pow((M.sin(t * 2) + 1) / 2, 6) + ")");
	for (let [x, y, w] of p.back) {
		box(x, y, w, Y - y, co[8]);
		box(x + 1, y - 2, w - 2, 2, co[8]);
		box(x, y, 1, Y - y, co[7]);
	}
	function building(x, y, w, id, near) {
		let face = near ? co[10] : co[5],
			shade = near ? co[5] : co[6],
			rim = day ? "#afe2ee" : night ? "#48528c" : east ? "#ffa781" : "#f47a60";
		box(x, y, w, Y - y, face);
		box(x + (light ? 0 : w - I(w / 3)), y, I(w / 3), Y - y, shade);
		if (id === 1) {
			box(x + 1, y - 2, w - 2, 2, face);
			box(x + I(w / 2), y - (big ? 5 : 3), 1, big ? 4 : 2, face);
			dot(x + I(w / 2), y - (big ? 6 : 4), red);
		}
		if (id === 2) {
			for (let i = 0; i < w; i++) box(x + i, y - I(i / 2), 1, I(i / 2) + 1, face);
		}
		if (id === 3) for (let j = y + 2; j < Y; j += 3) box(x, j, w - 1, 1, co[7]);
		box(x + (light ? w - 1 : 0), y, 1, Y - y, rim);
		for (let j = y + 2; j < Y - 1; j += 2)
			for (let i = x + 1; i < x + w - 1; i += 2) {
				let on = hash(i, j + I((t + hash(i, j) * 90) / 4) * 37) > (day ? 0.93 : night ? 0.49 : 0.69);
				dot(i, j, on ? (hash(j, i) > 0.68 ? "#ffefbb" : co[11]) : co[7]);
			}
		if (snow) box(x, y, w, 1, "#d4eaff");
		if (near && ev === "December") for (let i = 0; i < w; i += 2) dot(x + i, y + 1, pal[(i + x) % 7]);
	}
	for (let o of p.front) building(...o, false);
	let lamp =
		ev === "Habs night"
			? ["#ec263f", "#ffffff", "#386aff"][I(t * 0.7) % 3]
			: ev === "Canada Day"
				? I(t) % 2
					? red
					: white
				: ev === "Halloween"
					? I(t) % 2
						? "#ff741e"
						: "#b258ff"
					: "hsl(" + ((I(t / 4) * 79 + 335) % 360) + ",96%,66%)";
	let grey = day ? "#fcead3" : "#c6c6ea",
		s = H >= 100 ? 2 : 1;
	for (let y = P; y <= E; y++) {
		let w = I(((y - P) / (E - P)) ** 1.8 * (big ? 4 : 2));
		box(X - w - 1, y, 3 + 2 * w, 1, "#262439");
		dot(X - w, y, grey);
		dot(X + w, y, lamp);
		if (w > 1) dot(X, y, co[9]);
	}
	line(X, A, X, P, grey);
	for (let j = A + 2; j < P - 3; j += 3) dot(X, j, red);
	if (big) {
		box(X - 1, A + 7, 3, P - A - 7, "#736685");
		box(X, A + 6, 1, P - A - 6, grey);
	}
	box(X - s, P - 4 * s, 2 * s + 1, 2 * s, grey);
	box(X - s, P - 3 * s, 2 * s + 1, 1, lamp);
	for (let [i, r, c] of [
		[-2, 1, grey],
		[-1, 3, grey],
		[0, 4, lamp],
		[1, 4, "#171735"],
		[2, 3, lamp],
		[3, 2, grey],
	]) {
		let y = P + i * s;
		box(X - r * s, y, 2 * r * s + 1, s, c);
		if (i === 1) for (let j = -3 * s; j <= 3 * s; j += 2) dot(X + j, y, "#ffda8a");
	}
	dot(X, A, I(t * 2) % 2 ? "#680d31" : "#ff5850");
	for (let [x, y, w] of p.near) building(x, y, w, 0, true);
	for (let i = -rx; i <= rx; i++) {
		let f = M.sqrt(1 - (i * i) / (rx * rx)),
			y = dy + ry - I(f * ry);
		box(dx + i, y, 1, Y - y, "#26385a");
		box(dx + i, y, 1, 1 + I(f * ry * 0.56), i < 0 ? "#859aca" : "#c6ccd9");
		dot(dx + i, y, snow ? "#ffffff" : "#e9e0d6");
		dot(dx + i, dy + ry + 1, i % 2 ? co[11] : "#476391");
	}
	for (let r of [-0.58, 0.35]) line(dx + r * rx, dy + 1, dx + r * rx * 1.4, dy + ry - 1, "#5a6b96");
	box(0, Y - 2, W, 2, co[6]);
	for (let i = 1; i < W; i += 3) dot(i, Y - 2, i % 2 ? gold : grey);
	if (we === "Fog") for (let i = 0; i < 4; i++) box(0, Y * (0.45 + i * 0.12) + M.sin(t + i), W, Y * 0.11, "#dbcfe350");
	grad(Y, H, [co[7], co[6], "#070e22"]);
	let image = g.getImageData(0, 0, W, Y).data;
	for (let j = 0; j < H - Y; j++) {
		let shift = M.round(M.sin(j * 1.7 + t * 2) * (1 + j * 0.07));
		for (let x = 0; x < W; x++) {
			let i = 4 * ((Y - 1 - I(j * 1.4)) * W + clamp(x + shift, 0, W - 1));
			if (hash(j, x) > 0.36) dot(x, Y + j, "rgba(" + image[i] + "," + image[i + 1] + "," + image[i + 2] + ",.32)");
		}
		if (j % 3 != 1) box(X + shift - (j % 3), Y + j, 1 + (j % 4), 1, lamp);
		if (!day && j % 2) box(sx + shift - (j % 5), Y + j, 2 + (j % 6), 1, night ? "#b4b4db" : "#ffad60");
		dot(I((j * 13 + t) % W), Y + j, co[7]);
	}
	if (snow || rain)
		for (let i = 0; i < (W * H) / 57; i++)
			box(
				(hash(i, 55) * W + M.sin(t + i) * 2) % W,
				(t * (snow ? 5 : 30) + hash(i, 34) * H) % H,
				1,
				snow ? 1 : 3,
				snow ? white : "#91b5fd",
			);
	if ((ev === "Canada Day" && night) || ev === "New Year") fireworks();
	if (clock) drawClock(g, W, H, variant);
}
function drawClock(g, W, H, { sky }) {
	const { tx, tip } = PLANS[W + "x" + H];
	const time = ["22:00", "06:15", "12:30", "19:45"][sky - 1];
	let clockX = clamp(tx - 9, 1, W - 20);
	g.fillStyle = "#fff5df";
	for (const char of time) {
		const rows = glyph(char);
		for (let row = 0; row < 5; row++) {
			for (let col = 0; col < 3; col++) {
				if (Number(rows[row]) & (4 >> col)) g.fillRect(clockX + col, tip - 8 + row, 1, 1);
			}
		}
		clockX += 4;
	}
}

/** The scene `time` seconds into a slideshow, and the next while they cross-fade. */
export function sceneAt(time, scenes, each, fade, loop = true) {
	const n = Math.floor(time / each);
	const next = loop || n + 1 < scenes.length ? scenes[(n + 1) % scenes.length] : null;
	return { scene: scenes[n % scenes.length], next, amount: next ? smooth(((time % each) - each + fade) / fade) : 0 };
}

const overlays = new Map();
/** Draws what `sceneAt` gives, with one clock however far the fade is. */
export function drawToronto(g, t, { scene, next, amount }) {
	const { width, height } = g.canvas;
	drawScene(g, width, height, t, scene, !amount);
	if (!amount) return;
	if (!overlays.has(width)) {
		overlays.set(width, makeCanvas(width, height).getContext("2d", { willReadFrequently: true }));
	}
	const over = overlays.get(width);
	drawScene(over, width, height, t, next, false);
	g.globalAlpha = amount;
	g.drawImage(over.canvas, 0, 0);
	g.globalAlpha = 1;
	drawClock(g, width, height, amount > 0.5 ? next : scene);
}
