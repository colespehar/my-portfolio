import { calendarMonth } from "./information.js";

// Single-line lettering. Each pen lift becomes a separate move on the gantry.
const LETTERS = {
	A: "M0 6L2 0L4 6 M1 4H3", B: "M0 6V0H2Q5 0 3 3Q6 5 2 6Z", C: "M4 0H1L0 1V5L1 6H4",
	D: "M0 0H2L4 2V4L2 6H0Z", E: "M4 0H0V6H4 M0 3H3", F: "M4 0H0V6 M0 3H3",
	G: "M4 0H1L0 1V5L1 6H4V3H2", H: "M0 0V6 M4 0V6 M0 3H4", I: "M1 0H3 M2 0V6 M1 6H3",
	J: "M0 5L1 6H3L4 5V0", L: "M0 0V6H4", M: "M0 6V0L2 3L4 0V6", N: "M0 6V0L4 6V0",
	O: "M1 0H3L4 1V5L3 6H1L0 5V1Z", P: "M0 6V0H3L4 1V2L3 3H0",
	R: "M0 6V0H3L4 1V2L3 3H0 M2 3L4 6", S: "M4 0H1L0 1V2L1 3H3L4 4V5L3 6H0",
	T: "M0 0H4 M2 0V6", U: "M0 0V5L1 6H3L4 5V0", V: "M0 0L2 6L4 0",
	W: "M0 0L1 6L2 3L3 6L4 0", Y: "M0 0L2 3L4 0 M2 3V6",
	0: "M1 0H3L4 1V5L3 6H1L0 5V1Z", 1: "M1 1L2 0V6 M1 6H3",
	2: "M0 1L1 0H3L4 1V2L0 6H4", 3: "M0 0H3L4 1V2L3 3H2 M3 3L4 4V5L3 6H0",
	4: "M3 6V0L0 4H4", 5: "M4 0H0V3H3L4 4V5L3 6H0",
	6: "M4 0H1L0 2V5L1 6H3L4 5V4L3 3H0", 7: "M0 0H4L1 6",
	8: "M1 3L0 2V1L1 0H3L4 1V2L3 3H1L0 4V5L1 6H3L4 5V4L3 3", 9: "M4 3H1L0 2V1L1 0H3L4 1V4L3 6H0",
};
const MONTHS = [
	"JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
	"JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER",
];
const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

export function calendarPlot(date) {
	const { day, year, month, offset, days } = calendarMonth(date);
	const strokes = [];
	function lettering(text, x, y, size) {
		for (const char of String(text)) {
			for (const d of LETTERS[char].split(/ (?=M)/)) strokes.push([d, x, y, size]);
			x += 5.5 * size;
		}
	}
	const weeks = Math.ceil((offset + days) / 7);
	const left = 151, top = 176, cellWidth = 88, cellHeight = 258 / weeks;
	const right = left + 7 * cellWidth, bottom = top + weeks * cellHeight;
	lettering(MONTHS[month - 1], left, 93, 5.5);
	lettering(year, right - 101, 99, 4.75);
	for (const [i, name] of DAYS.entries()) lettering(name, left + i * cellWidth + 22, 148, 2.65);
	for (let row = 0; row <= weeks; row++) {
		const y = top + row * cellHeight;
		strokes.push([`M${left} ${y}H${right}`]);
	}
	for (let column = 0; column <= 7; column++) {
		const x = left + column * cellWidth;
		strokes.push([`M${x} ${top}V${bottom}`]);
	}

	for (let value = 1; value <= days; value++) {
		const position = offset + value - 1, text = String(value);
		const x = left + position % 7 * cellWidth;
		const y = top + Math.floor(position / 7) * cellHeight;
		const width = (text.length * 5.5 - 1.5) * 3.4;
		lettering(text, x + (cellWidth - width) / 2, y + 11, 3.4);
	}
	for (let value = 1; value < day; value++) {
		const position = offset + value - 1;
		const x = left + position % 7 * cellWidth + 63;
		const y = top + Math.floor(position / 7) * cellHeight + 30;
		strokes.push([`M${x} ${y}l4 4l8 -9`]);
	}
	const position = offset + day - 1;
	const x = left + position % 7 * cellWidth + cellWidth / 2;
	const y = top + Math.floor(position / 7) * cellHeight + 22;
	strokes.push([`M${x - 25} ${y}a25 16 0 1 1 50 0a25 16 0 1 1 -50 0`]);
	return strokes;
}
