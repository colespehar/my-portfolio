import { glyph } from "./pixels.js";

const TAU = 2 * Math.PI;

/** A replay of a Canadiens game, drawn 32 x 64 and doubled. */
export function drawCanadiens(pxc, frame) {
	const rink = "#234252",
		blue = "#479eff",
		red = "#ff3147",
		gold = "#ffbd4a",
		white = "#fff5df";
	const t = frame / 10,
		goal = t >= 2.4 && t < 4.6,
		final = t >= 6.3;
	const home = t < 2.4 ? "2" : "3";
	const clock = t < 2.4 ? "04:49" : "01:48";
	function ledBox(x, y, w, h, color) {
		pxc.fillStyle = color;
		pxc.fillRect(x * 2, y * 2, w * 2, h * 2);
	}
	function pixelText(str, y, color, scale = 1, x = Math.floor((32 - (4 * str.length - 1) * scale) / 2)) {
		for (const char of str) {
			const rows = glyph(char);
			for (let row = 0; row < 5; row++) {
				for (let col = 0; col < 3; col++) {
					if (Number(rows[row]) & (4 >> col)) ledBox(x + col * scale, y + row * scale, scale, scale, color);
				}
			}
			x += 4 * scale;
		}
	}
	ledBox(0, 0, 32, 64, goal ? "#210b19" : "#07121f");
	ledBox(1, 4, 1, 56, rink);
	ledBox(30, 4, 1, 56, rink);
	ledBox(4, 1, 24, 1, rink);
	ledBox(4, 62, 24, 1, rink);
	for (const y of [2, 61]) {
		ledBox(3, y, 1, 1, rink);
		ledBox(28, y, 1, 1, rink);
		ledBox(2, y === 2 ? 3 : 60, 1, 1, rink);
		ledBox(29, y === 2 ? 3 : 60, 1, 1, rink);
	}
	ledBox(2, 18, 28, 1, rink);
	ledBox(2, 46, 28, 1, rink);
	for (let i = 0; i < 32; i++) {
		const a = (TAU * i) / 32;
		ledBox(16 + Math.round(Math.cos(a) * 9), 32 + Math.round(Math.sin(a) * 9), 1, 1, goal ? "#702032" : "#172d40");
	}
	ledBox(2, 32, 28, 1, goal ? "#56172a" : "#342338");
	pixelText("CBJ", 5, blue, 2, 3);
	pixelText("4", 5, white, 2, 25);
	pixelText("MTL", 50, red, 2, 3);
	pixelText(home, 50, white, 2, 25);
	ledBox(4, 21, 24, 23, goal ? "#210b19" : "#07121f");
	if (goal) {
		pixelText("MTL", 23, gold);
		pixelText("GOAL", 32, white);
		const p = Math.floor(((t - 2.4) / 2.2) * 22);
		ledBox(5, 40, 22, 1, "#592238");
		ledBox(5, 40, p, 1, red);
	} else {
		pixelText(final ? "FINAL" : "P3", 23, gold);
		pixelText(final ? "4-3" : clock, 33, white);
	}
}
