import { randomFrom } from "./brush.js";
import { clamp, mod } from "./pixels.js";

// The games play themselves. Each is worked out once, from a seed, so it goes
// the same way every time. Changing a seed or a rule changes the stills too.

const RED = "#ff3147";
const BLUE = "#479eff";
const GOLD = "#ffbd4a";
const WHITE = "#fff5df";
const MINT = "#68ffd6";
const VIOLET = "#d691ff";
const BLACK = "#030609";
const GRID = "#0f1d27";

const LENGTH = 8; // Seconds before a game starts over.
const DIRECTIONS = [
	[1, 0],
	[0, 1],
	[-1, 0],
	[0, -1],
];

const same = ([x, y], [x2, y2]) => x === x2 && y === y2;

/** The next square, coming back in on the other side at an edge. */
const move = ([x, y], direction, width, height) => {
	const [dx, dy] = DIRECTIONS[direction];
	return [mod(x + dx, width), mod(y + dy, height)];
};

/** Takes the shortest way to the food, on a field 16 x 32. */
function playSnake(random, steps) {
	let snake = Array.from({ length: 18 }, (_, i) => (i < 11 ? [12 - i, 9] : [2, i - 1]));
	let food = [12, 22];
	let growing = 0;
	return Array.from({ length: steps }, () => {
		const frame = { snake, food };
		const seen = new Set(snake.map(String));
		const queue = [[snake[0], -1]];
		let direction = 0;
		for (const [point, first] of queue) {
			if (same(point, food)) {
				direction = first;
				break;
			}
			for (let d = 0; d < 4; d++) {
				const next = move(point, d, 16, 32);
				if (seen.has(String(next))) continue;
				seen.add(String(next));
				direction = first < 0 ? d : first;
				queue.push([next, direction]);
			}
		}
		const head = move(snake[0], direction, 16, 32);
		if (same(head, food)) {
			growing += 4;
			do food = [Math.floor(random() * 16), Math.floor(random() * 32)];
			while (same(head, food) || snake.some((part) => same(part, food)));
		}
		snake = [head, ...(growing ? snake : snake.slice(0, -1))];
		growing = Math.max(0, growing - 1);
		return frame;
	});
}

const ROWS = [RED, BLUE, GOLD, MINT, VIOLET, RED, BLUE, GOLD, MINT, VIOLET];
const PADDLE = 60;

/** The paddle follows the ball, on a field 32 x 64. */
function playBreaker(random, steps) {
	const gone = [50, 57, 58, 61, 65, 66, 67, 69, 70, 72, 73, 74, 75, 77, 78, 79]; // Partway through a game.
	let bricks = Array.from({ length: ROWS.length * 8 }, (_, n) => !gone.includes(n));
	let [x, y, dx, dy] = [10, 48, 1, -1];
	let paddle = 10;
	return Array.from({ length: steps }, () => {
		const frame = { bricks, paddle, ball: [x, y] };
		const wanted = x + random() * 4 - 2;
		paddle = clamp(paddle + clamp(wanted - paddle, -2, 2), 3, 28);
		x += dx;
		y += dy;
		if (x <= 0 || x >= 31) dx *= -1;
		if (y <= 0) dy = 1;
		if (y === PADDLE - 1) dy = -1;
		const brick = Math.floor((y - 3) / 3) * 8 + Math.floor(x / 4);
		if (bricks[brick]) {
			bricks = bricks.map((left, n) => left && n !== brick);
			dy *= -1;
		}
		return frame;
	});
}

/** Two riders who can't cross a trail, on a field 32 x 64. The game stops at a crash. */
function playCycles(random, steps) {
	const riders = [
		{ at: [6, 14], direction: 0 },
		{ at: [25, 49], direction: 2 },
	];
	const taken = new Set();
	let trails = [];
	let crashed = false;
	const free = (at, d) => !taken.has(String(move(at, d, 32, 64)));
	return Array.from({ length: steps }, () => {
		const frame = { trails };
		riders.forEach((rider, side) => {
			if (crashed) return;
			const ways = [0, 1, 3].map((turn) => mod(rider.direction + turn, 4)).filter((d) => free(rider.at, d));
			crashed = !ways.length;
			if (crashed) return;
			rider.direction = random() < 0.12 ? ways[Math.floor(random() * ways.length)] : ways[0];
			rider.at = move(rider.at, rider.direction, 32, 64);
			taken.add(String(rider.at));
			trails = [...trails, [...rider.at, side]];
		});
		return frame;
	});
}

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
	// Partway through a game, so there's a stack underneath with a gap in each row.
	for (const row of ["2211102211", "1122011122", "1022211221", "2211122101", "1102211122"]) {
		source.shift();
		source.push([...row].map(Number));
	}
	let board = source,
		shape = SHAPES.at(-1),
		x = 3,
		y = 0;
	const random = randomFrom(2026);
	function rotate(piece) {
		const turned = piece.map(([i, j]) => [-j, i]),
			left = Math.min(...turned.map(([i]) => i));
		return turned.map(([i, j]) => [i - left, j]);
	}
	const fits = (piece, px, py) =>
		piece.every(([i, j]) => px + i >= 0 && px + i < 10 && py + j < 20 && !board[py + j][px + i]);
	function nextPiece() {
		let piece = SHAPES[Math.floor(random() * SHAPES.length)],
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

// Seconds a step takes, and every step of the game.
const game = (step, play, seed) => ({ step, frames: play(randomFrom(seed), Math.ceil(LENGTH / step)) });
const GAMES = {
	"falling-blocks": { step: 0.09, frames: playBlocks() },
	snake: game(0.08, playSnake, 24),
	"brick-breaker": game(0.025, playBreaker, 2027),
	"light-cycles": game(0.05, playCycles, 2360),
};

/** Draws a game `t` seconds in, sized to the screen. */
export function drawGame(g, id, t) {
	const { width, height } = g.canvas;
	const { step, frames } = GAMES[id];
	const frame = frames[Math.floor(t / step) % frames.length];
	g.fillStyle = BLACK;
	g.fillRect(0, 0, width, height);
	if (id === "falling-blocks") return drawBlocks(g, frame);

	const unit = width / (id === "snake" ? 16 : 32);
	const cell = (x, y, color, w = 1, h = 1) => {
		g.fillStyle = color;
		g.fillRect(Math.round(x * unit), Math.round(y * unit), w * unit, h * unit);
	};
	if (id === "brick-breaker") {
		frame.bricks.forEach(
			(left, n) => left && cell((n % 8) * 4, 3 + Math.floor(n / 8) * 3, ROWS[Math.floor(n / 8)], 3, 2),
		);
		cell(frame.paddle - 3, PADDLE, MINT, 7);
		cell(...frame.ball, WHITE);
		return;
	}
	g.fillStyle = GRID;
	for (let x = width / 8; x < width; x += width / 8) g.fillRect(x, 0, 1, height);
	for (let y = width / 8; y < height; y += width / 8) g.fillRect(0, y, width, 1);
	if (id === "snake") {
		frame.snake.forEach((at, n) => cell(...at, n ? MINT : WHITE));
		cell(...frame.food, RED);
	} else {
		for (const [x, y, side] of frame.trails) cell(x, y, side ? GOLD : BLUE);
		for (const [x, y] of frame.trails.slice(-2)) cell(x, y, WHITE);
	}
}

function drawBlocks(g, frame) {
	const { width, height } = g.canvas,
		size = Math.floor(Math.min(width / 10, height / 20));
	const left = Math.floor((width - 10 * size) / 2),
		top = Math.floor((height - 20 * size) / 2);
	g.fillStyle = "#23180f";
	g.fillRect(left, top, size * 10, size * 20);
	function block(x, y, color) {
		g.fillStyle = color;
		g.fillRect(left + x * size, top + y * size, size - 1, size - 1);
	}
	frame.board.forEach((row, y) =>
		row.forEach((cell, x) => {
			if (cell) block(x, y, cell === 1 ? GOLD : WHITE);
		}),
	);
	for (const [x, y] of frame.shape) block(x + frame.x, y + frame.y, GOLD);
}
