import { clamp, mod } from "./pixels.js";

// Seconds a step takes in each game.
const STEPS = { snake: 0.095, "brick-breaker": 0.065, "light-cycles": 0.08 };
const DIRECTIONS = [
	[1, 0],
	[0, 1],
	[-1, 0],
	[0, -1],
];
const COLORS = {
	red: "#ff3147",
	blue: "#479eff",
	gold: "#ffbd4a",
	white: "#fff5df",
	mint: "#68ffd6",
};
/** Plays a game by itself for eight seconds and keeps every step. The seed makes it the same each time. */
function play(id, seed) {
	function random() {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 2 ** 32;
	}
	function initial() {
		return {
			snake: [
				[6, 8],
				[5, 8],
				[4, 8],
			],
			food: [12, 22],
			direction: 0,
			bricks: Array(40).fill(true),
			ball: [16, 19, 1, -1],
			paddle: 16,
			riders: [
				[6, 12, 0],
				[25, 21, 2],
			],
			trails: [],
			occupied: new Set(),
		};
	}
	let state = initial();
	const move = ([x, y], direction, width, height) => {
		const [dx, dy] = DIRECTIONS[direction];
		return [mod(x + dx, width), mod(y + dy, height)];
	};
	function updateSnake() {
		const head = state.snake[0],
			occupied = new Set(state.snake.map(String));
		const queue = [[head, -1]];
		for (const [point, first] of queue) {
			if (String(point) === String(state.food)) {
				state.direction = first;
				break;
			}
			for (let direction = 0; direction < 4; direction++) {
				const next = move(point, direction, 16, 32),
					key = String(next);
				if (occupied.has(key)) continue;
				occupied.add(key);
				state.direction = first < 0 ? direction : first;
				queue.push([next, state.direction]);
			}
		}
		const next = move(head, state.direction, 16, 32);
		if (state.snake.some((p) => String(p) === String(next))) {
			state = initial();
			return;
		}
		state.snake.unshift(next);
		if (String(next) !== String(state.food)) {
			state.snake.pop();
			return;
		}
		if (state.snake.length >= 512) {
			state = initial();
			return;
		}
		do {
			state.food = [Math.floor(random() * 16), Math.floor(random() * 32)];
		} while (state.snake.some((p) => String(p) === String(state.food)));
	}
	function updateBreaker() {
		let [x, y, dx, dy] = state.ball;
		const follow = (position, target) => clamp(position + clamp(target - position, -2, 2), 3, 28);
		state.paddle = follow(state.paddle, x + random() * 4 - 2);
		random(); // Keeps the rally the one it was designed with.
		x += dx;
		y += dy;
		if (x <= 0 || x >= 31) dx *= -1;
		if (y <= 0) dy = 1;
		if (y === 28 && Math.abs(x - state.paddle) < 4) dy = -1;
		if (y < 0 || y > 31) {
			state.ball = [16, 18, random() < 0.5 ? -1 : 1, -1];
			return;
		}
		const brick = Math.floor((y - 2) / 3) * 8 + Math.floor(x / 4);
		if (state.bricks[brick]) {
			state.bricks[brick] = false;
			dy *= -1;
			if (!state.bricks.some(Boolean)) state.bricks.fill(true);
		}
		state.ball = [x, y, dx, dy];
	}
	function updateCycles() {
		for (const [side, rider] of state.riders.entries()) {
			let direction = rider[2];
			const step = (d) => move(rider, d, 32, 32);
			const options = [direction, mod(direction + 1, 4), mod(direction - 1, 4)].filter(
				(d) => !state.occupied.has(String(step(d))),
			);
			direction = (random() < 0.2 ? options[Math.floor(random() * options.length)] : options[0]) ?? direction;
			const next = step(direction),
				key = String(next);
			if (state.occupied.has(key)) {
				state = initial();
				return;
			}
			state.occupied.add(key);
			state.trails.push([...next, side]);
			state.riders[side] = [...next, direction];
		}
	}
	const update = { snake: updateSnake, "brick-breaker": updateBreaker, "light-cycles": updateCycles }[id];
	const snapshots = [];
	for (let step = 0; step <= Math.ceil(8 / STEPS[id]); step++) {
		if (id === "snake") snapshots.push({ snake: state.snake.slice(), food: state.food });
		else if (id === "brick-breaker")
			snapshots.push({ bricks: state.bricks.slice(), paddle: state.paddle, ball: state.ball });
		else snapshots.push({ trails: state.trails.slice() });
		update();
	}
	return snapshots;
}
const DEMOS = Object.fromEntries(Object.keys(STEPS).map((id, index) => [id, play(id, 2026 + index)]));
const SHAPES = [
	[
		[0, 0],
		[1, 0],
		[2, 0],
		[3, 0],
	],
	[
		[0, 0],
		[1, 0],
		[0, 1],
		[1, 1],
	],
	[
		[0, 0],
		[1, 0],
		[2, 0],
		[1, 1],
	],
	[
		[0, 0],
		[1, 0],
		[2, 0],
		[2, 1],
	],
	[
		[1, 0],
		[0, 1],
		[1, 1],
		[2, 0],
	],
	[
		[0, 0],
		[1, 0],
		[1, 1],
		[2, 1],
	],
	[
		[0, 0],
		[1, 0],
		[2, 0],
		[0, 1],
	],
];
/** Puts each piece where it leaves the fewest gaps. */
function playBlocks() {
	const emptyRow = () => Array(10).fill(0),
		source = Array.from({ length: 20 }, emptyRow);
	source[16][1] = 2;
	source[17].splice(1, 5, 2, 2, 0, 1, 1);
	source[18].splice(1, 5, 2, 2, 1, 1, 1);
	source[19].splice(0, 6, 2, 2, 2, 1, 1, 1);
	let board = source,
		shape = SHAPES.at(-1),
		x = 3,
		y = 0;
	let seed = 2026;
	function rotate(piece) {
		const turned = piece.map(([i, j]) => [-j, i]),
			left = Math.min(...turned.map(([i]) => i));
		return turned.map(([i, j]) => [i - left, j]);
	}
	const fits = (piece, px, py) =>
		piece.every(([i, j]) => px + i >= 0 && px + i < 10 && py + j < 20 && !board[py + j][px + i]);
	function nextPiece() {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		let piece = SHAPES[Math.floor((seed / 2 ** 32) * SHAPES.length)],
			lowest = Infinity;
		for (let rotation = 0; rotation < 4; rotation++, piece = rotate(piece)) {
			for (let column = 0; column < 10; column++) {
				if (!fits(piece, column, 0)) continue;
				let row = 0;
				while (fits(piece, column, row + 1)) row++;
				const candidate = board.map((line) => line.slice());
				for (const [i, j] of piece) candidate[row + j][column + i] = 1;
				let cost = -20 * candidate.filter((line) => line.every(Boolean)).length;
				for (let i = 0; i < 10; i++) {
					let covered = false;
					for (let j = 0; j < 20; j++) {
						if (candidate[j][i]) {
							if (!covered) cost += 20 - j;
							covered = true;
						} else if (covered) cost += 7;
					}
				}
				if (cost < lowest) {
					lowest = cost;
					shape = piece;
					x = column;
				}
			}
		}
		y = 0;
	}
	const frames = [];
	for (let i = 0; i < 112; i++) {
		frames.push({ board: board.map((row) => row.slice()), shape, x, y });
		if (fits(shape, x, y + 1)) {
			y++;
			continue;
		}
		for (const [j, k] of shape) board[y + k][x + j] = 1 + ((i + 1) % 2);
		board = board.filter((row) => !row.every(Boolean));
		while (board.length < 20) board.unshift(emptyRow());
		nextPiece();
	}
	return frames;
}
const BLOCKS = playBlocks();
/** Draws a game `t` seconds in, sized to the screen. */
export function drawGame(g, id, t) {
	if (id === "falling-blocks") return drawBlocks(g, t);
	const { width, height } = g.canvas,
		step = STEPS[id],
		frames = DEMOS[id];
	const state = frames[Math.floor(t / step) % frames.length];
	const { red, blue, gold, white, mint } = COLORS;
	function pixel(x, y, w, h, color) {
		g.fillStyle = color;
		g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
	}
	pixel(0, 0, width, height, "#030609");
	if (id === "snake") {
		const unit = Math.min(width / 16, height / 32),
			left = (width - 16 * unit) / 2;
		const draw = (x, y, color) => pixel(left + x * unit, y * unit, unit, unit, color);
		state.snake.forEach(([x, y], index) => draw(x, y, index ? mint : white));
		draw(...state.food, red);
		return;
	}
	const unit = Math.min(width, height) / 32,
		left = (width - 32 * unit) / 2,
		top = (height - 32 * unit) / 2;
	const cell = (x, y, color, w = 1, h = 1) => pixel(left + x * unit, top + y * unit, w * unit, h * unit, color);
	if (id === "brick-breaker") {
		const palette = [red, blue, gold, mint, "#d691ff"];
		state.bricks.forEach((shown, index) => {
			if (shown) cell((index % 8) * 4, 2 + Math.floor(index / 8) * 3, palette[Math.floor(index / 8)], 3, 2);
		});
		cell(state.paddle - 3, 29, mint, 7);
		cell(state.ball[0], state.ball[1], white);
	} else {
		for (const [x, y, side] of state.trails) cell(x, y, side ? red : mint);
	}
}
function drawBlocks(g, t) {
	const { width, height } = g.canvas,
		size = Math.floor(Math.min(width / 10, height / 20));
	const left = Math.floor((width - 10 * size) / 2),
		top = Math.floor((height - 20 * size) / 2);
	g.fillStyle = "#030609";
	g.fillRect(0, 0, width, height);
	g.fillStyle = "#23180f";
	g.fillRect(left, top, size * 10, size * 20);
	const f = BLOCKS[Math.floor(t / 0.09) % BLOCKS.length];
	function block(x, y, color) {
		g.fillStyle = color;
		g.fillRect(left + x * size, top + y * size, size - 1, size - 1);
	}
	f.board.forEach((row, y) =>
		row.forEach((cell, x) => {
			if (cell) block(x, y, cell === 1 ? "#ffbd4a" : "#fff5df");
		}),
	);
	for (const [x, y] of f.shape) block(x + f.x, y + f.y, "#ffbd4a");
}
