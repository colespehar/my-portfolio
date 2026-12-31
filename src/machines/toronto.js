import { TAU } from "./brush.js";
import { box, disk, floor, gold, gradient, hash, ice, mod, rose, blue, text } from "./pixels.js";

const PALETTES = {
	night: [["#080e25", "#18244b", "#463c64"], "#191f38", "#2a3658", "#0d1c32", "#344a67", "#f5c986", "#aeb9ed"],
	sunrise: [["#252955", "#a35f83", "#ffb782"], "#614568", "#926785", "#1c2d48", "#634b70", "#ffd8a1", "#ffe6ac"],
	day: [["#216ba5", "#66b8ce", "#c9e0cd"], "#56788c", "#8bb7bb", "#14617e", "#2a9ba2", "#e8f2d7", "#fff6c2"],
	sunset: [["#1f1c4b", "#943f68", "#ff9665"], "#503557", "#925066", "#292844", "#693c58", "#ffd585", "#ffd080"],
	cloud: [["#233c56", "#536e83", "#a6adb0"], "#415971", "#76909c", "#223d55", "#526e7c", "#dbe7db", "#dce4dc"],
	rain: [["#101b35", "#304360", "#665d78"], "#25314a", "#4d546c", "#172740", "#405270", "#eec187", "#a9bddc"],
	snow: [["#0d2444", "#364d69", "#798d9e"], "#3b4f66", "#71869c", "#233e57", "#536779", "#fce0b3", "#e9ecec"],
	fog: [["#20344d", "#667784", "#a4a394"], "#596771", "#838889", "#3b5364", "#6b7880", "#efcc94", "#e6dec2"],
	storm: [["#0c1028", "#252c47", "#57516a"], "#232b45", "#41485d", "#10192f", "#35435b", "#e9ae7c", "#c8cae7"],
};
const CLOCKS = {
	night: "22:00",
	sunrise: "06:15",
	day: "12:30",
	sunset: "19:45",
	cloud: "14:15",
	rain: "19:20",
	snow: "20:00",
	fog: "07:10",
	storm: "21:35",
};
export const timeIn = (key) => CLOCKS[key] || "22:00";
export const skyAt = (t) => ["night", "sunrise", "day", "sunset"][floor(t / 2) % 4];
export const skyTop = (key) => (PALETTES[key] || PALETTES.night)[0][0];

const farBuildings = [
	[0, 60, 5],
	[5, 65, 4],
	[9, 54, 5],
	[14, 64, 4],
	[18, 56, 6],
	[25, 63, 5],
	[30, 59, 4],
	[34, 49, 7],
	[41, 54, 4],
	[45, 46, 7],
	[52, 58, 5],
	[57, 52, 7],
];
const frontBuildings = [
	[1, 72, 5],
	[7, 68, 5],
	[14, 75, 5],
	[20, 68, 5],
	[27, 71, 5],
	[33, 64, 5],
	[39, 59, 5],
	[45, 62, 6],
	[52, 54, 6],
	[59, 67, 5],
];
/** The city from the lake: a named scene, or the four skies in turn. */
export function toronto(t, selected) {
	const key = selected || skyAt(t);
	const [sky, bg, edge, lake, reflection, windowLight, sun] = PALETTES[key] || PALETTES.night;
	const night = !["sunrise", "day", "sunset", "cloud", "fog"].includes(key),
		weather = ["rain", "storm", "snow"].includes(key);
	gradient(0, 92, sky);
	if (night && !weather)
		for (let i = 0; i < 18; i++) box(5 + hash(i, 1) * 53, 19 + hash(i, 3) * 29, 1, 1, i % 4 ? "#6b719b" : "#e2d4bc");
	if (["night", "sunrise", "day", "sunset"].includes(key)) {
		const x = key === "sunset" ? 12 : 49,
			y = key === "day" ? 36 : key === "night" ? 30 : 49;
		disk(x, y, key === "night" ? 5 : 7, sun);
		if (key === "night") disk(x + 3, y - 2, 5, "#222c50");
	}
	if (!night || weather)
		for (let i = 0; i < 8; i++) {
			const x = mod(hash(i, 4) * 72 + t * 1.4, 75) - 8,
				y = 28 + hash(i, 5) * 30;
			box(x, y, 6 + hash(i, 6) * 13, 1, night ? "#87869a60" : "#f7dbc775");
		}
	for (const [x, y, w] of farBuildings) {
		box(x, y, w, 92 - y, bg);
		box(x, y, 1, 92 - y, edge);
	}
	const warm =
		key === "canada-day"
			? "#ff5574"
			: key === "halloween"
				? "#ff974d"
				: key === "habs-night"
					? floor(t * 1.5) % 2
						? blue
						: rose
					: "#ff738c";
	const skyline = key === "day" ? "#225069" : "#122139";
	for (const [x, y, w] of frontBuildings) {
		box(x, y, w, 92 - y, skyline);
		box(x, y, 1, 92 - y, edge);
		if (key === "snow" || key === "december") box(x, y, w, 1, "#b8d3df");
		for (let j = y + 3; j < 89; j += 3)
			for (let i = x + 2; i < x + w - 1; i += 2) {
				if (hash(i, j) > 0.3) box(i, j, 1, 1, hash(j, i) > 0.46 ? windowLight : edge);
			}
	}
	box(25, 29, 1, 18, "#f4dacd");
	box(25, 28, 1, 1, warm);
	box(24, 39, 3, 29, "#c6b6c6");
	box(21, 48, 9, 1, "#d5c5cf");
	box(18, 49, 15, 2, "#ddd0cd");
	box(19, 51, 13, 2, warm);
	box(21, 53, 9, 2, "#7a5a78");
	for (let j = 55; j < 89; j++) {
		const width = 1 + floor((j - 55) / 13);
		box(25 - width, j, 2 * width + 1, 1, "#77657c");
		box(25 - width, j, 1, 1, "#b2a0b5");
		box(25 + width, j, 1, 1, warm);
	}
	for (let i = -9; i <= 9; i++) {
		const y = 87 - floor(Math.sqrt(81 - i * i) * 0.57);
		box(12 + i, y, 1, 91 - y, "#4f617f");
		box(12 + i, y, 1, 1, "#bec7cf");
	}
	box(0, 91, 64, 1, edge);
	for (let x = 3; x < 64; x += 5) box(x, 90, 1, 1, windowLight);
	gradient(92, 128, [reflection, lake, "#081828"]);
	for (let j = 0; j < 34; j++)
		for (let i = 0; i < 7; i++) {
			const x = hash(j, i) * 64;
			if (hash(i + 19, j) > 0.28) box(x, 93 + j, 1 + hash(i, j) * 5, 1, hash(i, 24 + j) > 0.48 ? reflection : edge);
		}
	for (let j = 0; j < 31; j += 2) {
		const x = 25 + Math.round(Math.sin(j * 0.76 + t * 2) * (1 + j * 0.15));
		box(x, 94 + j, 2 + (j % 4), 1, j % 3 ? warm : "#ffb2a3");
		if (key !== "cloud" && key !== "fog")
			box((key === "sunset" ? 12 : 49) + Math.sin(j + t) * (j * 0.11 + 1), 94 + j, 2 + (j % 4), 1, j % 3 ? edge : sun);
	}
	if (key === "fog") for (let i = 0; i < 3; i++) box(0, 66 + i * 6 + Math.sin(t + i) * 2, 64, 2, "#dfd9d455");
	if (weather || key === "december")
		for (let i = 0; i < 36; i++) {
			const snow = key === "snow" || key === "december";
			const y = mod(hash(i, 76) * 128 + t * (snow ? 11 : 64), 128);
			const x = mod(hash(i, 34) * 64 - y * (snow ? 0.03 : 0.12), 64);
			box(x, y, 1, snow ? 1 : 3, snow ? "#deebf5b0" : "#8cb5d066");
		}
	if (key === "new-year" || key === "canada-day")
		for (let i = 0; i < 2; i++)
			for (let j = 0; j < 12; j++) {
				const r = 2 + mod(t * 0.8 + i * 0.55, 1) * 9,
					a = (j * TAU) / 12;
				box(11 + i * 39 + Math.cos(a) * r, 32 + i * 7 + Math.sin(a) * r, 1, 1, i ? rose : gold);
			}
	box(4, 5, 2, 5, night ? gold : ice);
	text("TORONTO", 10, 5, 1, ice);
	text(timeIn(key), 40, 5, 1, ice);
}
export const SCENES = [
	"night",
	"sunrise",
	"day",
	"sunset",
	"cloud",
	"rain",
	"snow",
	"fog",
	"storm",
	"canada-day",
	"halloween",
	"december",
	"new-year",
	"habs-night",
];
