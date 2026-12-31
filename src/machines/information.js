import { glyph, mod } from "./pixels.js";

const TORONTO_DATE = new Intl.DateTimeFormat("en-CA", {
	timeZone: "America/Toronto", day: "numeric", month: "numeric", year: "numeric",
});
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const COLORS = { background: "#0b1724", white: "#f4f1df", mint: "#83e8bd", soft: "#98bcc4", line: "#254253" };

function panel(context) {
	const { width, height } = context.canvas;
	function rect(x, y, w, h, fill) {
		context.fillStyle = fill;
		context.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
	}
	function text(value, x, y, fill, size = 1) {
		for (const char of String(value)) {
			const rows = glyph(char);
			for (let row = 0; row < 5; row++) {
				for (let col = 0; col < 3; col++) {
					if (Number(rows[row]) & (4 >> col)) rect(x + col * size, y + row * size, size, size, fill);
				}
			}
			x += 4 * size;
		}
	}
	function center(value, y, fill, size = 1) {
		text(value, Math.floor((width - (String(value).length * 4 - 1) * size) / 2), y, fill, size);
	}
	return { width, height, rect, text, center };
}

export function calendarMonth(date = new Date()) {
	const parts = Object.fromEntries(TORONTO_DATE.formatToParts(date).map(({ type, value }) => [type, Number(value)]));
	const { day, month, year } = parts;
	return {
		day, year, month, name: MONTHS[month - 1],
		offset: new Date(Date.UTC(year, month - 1, 1)).getUTCDay(),
		days: new Date(Date.UTC(year, month, 0)).getUTCDate(),
	};
}

export function drawCalendar(context, seconds, date) {
	const { width, height, rect, text, center } = panel(context);
	const { day, year, name, offset, days } = calendarMonth(date);
	const compact = width === 32;
	const { background, white, mint, soft, line } = COLORS;
	rect(0, 0, width, height, background);
	if (compact) {
		center(name, 3, mint);
		center(String(day), 11, white, 3);
		center(day + "/" + days, 56, soft);
	} else {
		text("TORONTO", 4, 6, mint);
		text(String(year), 44, 6, soft);
		rect(4, 15, 56, 1, line);
		center(name, 21, white, 3);
		rect(4, 38, 56, 1, line);
		["S", "M", "T", "W", "T", "F", "S"].forEach((letter, i) => text(letter, 3 + i * 9, 43, soft));
		center(day + " OF " + days, 111, mint);
		rect(4, 121, 56, 2, line);
		rect(4, 121, 56 * day / days, 2, mint);
	}

	const progress = Math.min(day - 1, Math.floor(mod(seconds, 8) * 38));
	for (let value = 1; value <= days; value++) {
		const cell = value - 1 + offset;
		const x = compact ? 2 + (cell % 7) * 4 : 1 + (cell % 7) * 9;
		const y = compact ? 29 + Math.floor(cell / 7) * 4 : 52 + Math.floor(cell / 7) * 9;
		const today = value === day;
		const passed = value <= progress;
		const fill = today ? mint : passed ? "#347365" : "#233a49";
		rect(x, y, compact ? 3 : 8, compact ? 3 : 7, fill);
		if (!compact) {
			const label = String(value);
			text(label, x + (label.length === 1 ? 2 : 0), y + 1, today ? background : passed ? white : soft);
		}
	}
}

const SAMPLE_FLIGHTS = [
	{ airline: "AIR CANADA", code: "AC1020", from: "YYZ", to: "FLL", altitude: "1700 M", direction: "NW", color: "#e95b69", sky: ["#316da0", "#99c4d5"] },
	{ airline: "PORTER", code: "PD2422", from: "YUL", to: "YTZ", altitude: "1250 M", direction: "E", color: "#355780", sky: ["#5e638e", "#ffbc90"] },
	{ airline: "WESTJET", code: "WS654", from: "YYZ", to: "YYC", altitude: "2800 M", direction: "N", color: "#53c5b7", sky: ["#10233e", "#355275"] },
];

function plane(context, x, y, unit, tail) {
	const silhouette = [[0,9],[3,6],[8,5],[23,5],[31,0],[36,0],[34,7],[37,9],[32,11],[24,11],[17,15],[12,15],[14,11],[3,11]];
	context.save();
	context.translate(x, y);
	context.scale(unit, unit);
	context.beginPath();
	silhouette.forEach(([px, py], i) => i ? context.lineTo(px, py) : context.moveTo(px, py));
	context.closePath();
	context.fillStyle = "#f7f7ef";
	context.fill();
	context.fillStyle = tail;
	context.beginPath();
	context.moveTo(24, 5);context.lineTo(31, 0);context.lineTo(36, 0);context.lineTo(34, 5);
	context.closePath();context.fill();
	context.fillStyle = "#29475a";
	for (let i = 4; i < 29; i += 2) context.fillRect(i, 7, 1, 1);
	context.fillRect(15, 12, 5, 2);
	context.restore();
}

export function drawFlights(context, seconds) {
	const { width, height, rect, text, center } = panel(context);
	const compact = width === 32, halfway = compact ? 26 : 54;
	const flight = SAMPLE_FLIGHTS[Math.floor(mod(seconds, 9) / 3)];
	const sky = context.createLinearGradient(0, 0, 0, halfway);
	flight.sky.forEach((color, index) => sky.addColorStop(index, color));
	rect(0, 0, width, halfway, sky);
	rect(0, halfway, width, height - halfway, COLORS.background);
	rect(0, halfway, width, 1, "#6e92a5");
	center(compact ? "FLIGHTS" : "TORONTO AIR", compact ? 2 : 5, "#ffffff");
	if (!compact) {
		rect(8 + mod(seconds * 2, 12), 19, 11, 2, "#ffffff60");
		rect(44 - mod(seconds, 7), 43, 11, 2, "#ffffff60");
	}
	const float = Math.sin(seconds * Math.PI / 2) * (compact ? 1 : 2);
	plane(context, compact ? 4 : 12, (compact ? 10 : 21) + float, compact ? .65 : 1.04, flight.color);
	if (compact) {
		center(flight.code, 29, COLORS.white);
		center(flight.from + "-" + flight.to, 38, COLORS.mint);
		center(flight.altitude, 47, COLORS.white);
		center("DEMO", 57, COLORS.soft);
	} else {
		text(flight.airline, 4, 61, COLORS.soft);
		const codeX = width - 3 - (flight.code.length * 4 - 1);
		if (codeX > 4 + flight.airline.length * 4) text(flight.code, codeX, 61, COLORS.white);
		else center(flight.code, 71, COLORS.white);
		center(flight.from + "-" + flight.to, 82, COLORS.mint, 2);
		rect(4, 97, 56, 1, COLORS.line);
		text(flight.altitude, 4, 103, COLORS.white);
		text(flight.direction, flight.direction.length === 1 ? 56 : 52, 103, COLORS.soft);
		center("SAMPLE FLIGHT", 118, COLORS.soft);
	}
}
