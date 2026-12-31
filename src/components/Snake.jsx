import React, { useEffect, useRef, useState } from "react";

const COLS = 30;
const ROWS = 16;
const CELL = 16;
const STEP = 115;
const DEMO_STEPS = 80;
const KEYS = {
	ArrowUp: [0, -1], w: [0, -1],
	ArrowDown: [0, 1], s: [0, 1],
	ArrowLeft: [-1, 0], a: [-1, 0],
	ArrowRight: [1, 0], d: [1, 0],
};

// These would scroll the page away from the game.
const SCROLLS = [" ", "PageUp", "PageDown", "Home", "End"];

const hits = ([x, y], body) => x < 0 || y < 0 || x >= COLS || y >= ROWS || body.some((at) => at[0] === x && at[1] === y);

/** The safe move that ends nearest the food. */
const steer = ({ snake, heading: [dx, dy], food }) => {
	const [x, y] = snake[0];
	const far = ([a, b]) => Math.abs(x + a - food[0]) + Math.abs(y + b - food[1]);
	return (far([-dx, -dy]) < far([dx, dy]) ? [[dy, dx], [-dy, -dx], [dx, dy]] : [[dx, dy], [dy, dx], [-dy, -dx]])
		.filter(([a, b]) => !hits([x + a, y + b], snake.slice(0, -1)))
		.sort((a, b) => far(a) - far(b))[0];
};

/**
 * Snake, steered with the arrow keys or by swiping. Calls `onEnd` with the score.
 * With `demo` it plays itself for a while, until the visitor selects it. `held` freezes the demo.
 */
export default function Snake({ onEnd, demo, held }) {
	const canvas = useRef(null);
	const game = useRef(null);
	const end = useRef(onEnd);
	const [score, setScore] = useState(0);
	const [paused, setPaused] = useState(demo); // A demo has no focus, so it waits once it stops being one.
	const stopped = demo ? held : paused;

	useEffect(() => {
		end.current = onEnd;
	}, [onEnd]);

	useEffect(() => {
		const ctx = canvas.current.getContext("2d");
		const free = (snake) => {
			for (;;) {
				const at = [Math.floor(Math.random() * COLS), Math.floor(Math.random() * ROWS)];
				if (!snake.some(([x, y]) => x === at[0] && y === at[1])) return at;
			}
		};
		// Pausing runs this again, and must not start a new game.
		if (!game.current) {
			const start = [[8, 8], [7, 8], [6, 8]];
			game.current = { snake: start, turns: [], heading: [1, 0], food: free(start), steps: 0 };
			if (!demo) canvas.current.focus({ preventScroll: true });
		}

		const draw = () => {
			const css = getComputedStyle(canvas.current);
			const { snake, food } = game.current;
			ctx.clearRect(0, 0, COLS * CELL, ROWS * CELL);
			const block = ([x, y], colour) => {
				ctx.fillStyle = colour;
				ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
			};
			snake.forEach((at) => block(at, css.getPropertyValue("--green")));
			block(food, css.getPropertyValue("--red"));
		};
		draw();
		if (stopped) return;

		const timer = setInterval(() => {
			const g = game.current;
			g.steps += 1;
			g.heading = (demo ? steer(g) : g.turns.shift()) ?? g.heading;
			const head = [g.snake[0][0] + g.heading[0], g.snake[0][1] + g.heading[1]];
			const ate = head[0] === g.food[0] && head[1] === g.food[1];
			const body = ate ? g.snake : g.snake.slice(0, -1);
			if (hits(head, body) || (demo && g.steps > DEMO_STEPS)) {
				clearInterval(timer);
				end.current(g.snake.length - 3);
				return;
			}
			g.snake = [head, ...body];
			if (ate) {
				g.food = free(g.snake);
				setScore(g.snake.length - 3);
			}
			draw();
		}, STEP);
		return () => clearInterval(timer);
	}, [stopped, demo]);

	const turn = (to) => {
		if (demo) return;
		const { turns, heading } = game.current;
		const last = turns[turns.length - 1] ?? heading;
		// Never straight back on itself, and never more than two turns ahead.
		if (turns.length < 2 && last[0] !== -to[0] && last[0] !== to[0]) turns.push(to);
	};
	const from = useRef(null);

	return (
		<div className="snake">
			<canvas
				ref={canvas}
				width={COLS * CELL}
				height={ROWS * CELL}
				style={demo ? { touchAction: "auto" } : undefined} // So that a swipe still scrolls the page.
				tabIndex={0}
				role="application"
				aria-label="Snake. Steer with the arrow keys. Escape quits."
				onFocus={() => setPaused(false)}
				onBlur={() => setPaused(true)}
				onKeyDown={(e) => {
					if (e.key === "Escape") onEnd(score);
					if (e.ctrlKey || e.metaKey || e.altKey) return;
					if (!demo && SCROLLS.includes(e.key)) e.preventDefault();
					const to = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; // Caps Lock may be on.
					if (!to) return;
					e.preventDefault();
					turn(to);
				}}
				onPointerDown={(e) => {
					from.current = [e.clientX, e.clientY];
				}}
				onPointerMove={(e) => {
					if (!from.current || !e.buttons) return;
					const [x, y] = [e.clientX - from.current[0], e.clientY - from.current[1]];
					if (Math.max(Math.abs(x), Math.abs(y)) < 18) return;
					turn(Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)]);
					from.current = [e.clientX, e.clientY];
				}}
				onPointerUp={() => {
					from.current = null;
				}}
			/>
			<p>
				<span>{demo && held ? "Paused. Select it to play." : demo ? "Playing itself. Select it to take over." : paused ? "Paused. Select the game to carry on." : "Arrow keys or swipe."}</span>
				<span>Score {score}</span>
			</p>
		</div>
	);
}
