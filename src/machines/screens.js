import { drawCalendar, drawFlights } from "./information.js";
import { drawGame } from "./games.js";
import { glyph, mod } from "./pixels.js";
import { drawToronto, sceneAt, SCENES } from "./toronto.js";

const ink = "#0b1421",
	ice = "#eaf2ed",
	muted = "#8ba6b0",
	mint = "#5ce7bb",
	gold = "#ffbd70",
	rose = "#ff6780",
	blue = "#68a9ff";
let ctx;
function box(x, y, w, h, c) {
	ctx.fillStyle = c;
	ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function text(s, x, y, k = 1, c = ice) {
	for (const ch of String(s).toUpperCase()) {
		const pattern = glyph(ch);
		for (let row = 0; row < 5; row++)
			for (let col = 0; col < 3; col++) if (Number(pattern[row]) & (4 >> col)) box(x + col * k, y + row * k, k, k, c);
		x += 4 * k;
	}
}
function header(name, value, accent = mint) {
	box(0, 0, 64, 128, ink);
	box(4, 6, 2, 5, accent);
	text(name, 9, 6, 1, accent);
	if (value) text(value, 60 - (4 * String(value).length - 1), 6, 1, muted);
	box(4, 15, 56, 1, "#24374a");
}
function tile(x, y, w, h, c, shine) {
	box(x + 1, y, w - 2, h, c);
	box(x, y + 1, w, h - 2, c);
	box(x + 2, y + 1, w - 4, 1, shine);
}
const centered = (s, y, k = 1, c = ice) => text(s, Math.floor((64 - (4 * String(s).length - 1) * k) / 2), y, k, c);

/** The hockey game, 64 lights across. */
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

/** The same for the desk, 32 across. */
function smallScoreboard(t) {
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
}

/** Draws a screen as it is `t` seconds in. `sky` picks a Toronto; without one, it goes through a day. */
export function drawScreen(context, id, t, sky) {
	if (id === "toronto-skyline") drawToronto(context, t, sky ?? sceneAt(t, SCENES.slice(0, 4), 2, 0.54));
	else if (id === "calendar") drawCalendar(context, t);
	else if (id === "flights-overhead") drawFlights(context, t);
	else if (id === "montreal-canadiens") {
		ctx = context;
		context.canvas.width === 64 ? scoreboard(t) : smallScoreboard(t);
	} else drawGame(context, id, t);
}

let lastSkyline;
/** For the page's list, where Toronto goes through all its scenes. Games join once they have got going. */
export function drawTile(context, id, t) {
	if (id === "montreal-canadiens") return drawScreen(context, id, t);
	if (id !== "toronto-skyline") return drawScreen(context, id, t + 5.5);
	// Slow to draw, and hardly moves.
	const tick = Math.floor(t * 10);
	if (tick === lastSkyline) return;
	lastSkyline = tick;
	drawScreen(context, id, t, sceneAt(t, SCENES, 3, 0.65));
}
