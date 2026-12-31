import React, { useEffect, useRef, useState } from "react";
import Snake from "./Snake.jsx";
import { EXPERIENCE, SKILLS } from "../data/profile.js";
import { SELECTED } from "../data/projects.js";

const Work = () => (
	<ul>
		{SELECTED.map(({ id, title, note, href }) => (
			<li key={id}><a href={href}>{title}</a><span>{note}</span></li>
		))}
	</ul>
);

const COMMANDS = {
	help: () => <p>Try: {Object.keys(COMMANDS).join(", ")}</p>,
	work: Work,
	stack: () => SKILLS.map(([name, list]) => <p key={name}><b>{name}</b><br />{list}</p>),
	experience: () => (
		<ul>
			{EXPERIENCE.map(({ when, title, where }) => <li key={when}><b>{title}, {where}</b><span>{when}</span></li>)}
		</ul>
	),
	interests: () => <p>Cycling, golf and watches: collecting, wearing, building and reading about them.</p>,
	contact: () => (
		<p>
			<a href="#contact">Send me a message</a>, or find me on{" "}
			<a href="https://www.linkedin.com/in/colespehar/" target="_blank" rel="noreferrer">LinkedIn</a> and{" "}
			<a href="https://github.com/colespehar" target="_blank" rel="noreferrer">GitHub</a>.
		</p>
	),
	snake: null, // Handled in `run`, because it takes over the screen.
	clear: null,
};
const BUTTONS = ["work", "stack", "experience", "interests", "contact", "snake"];

// What it types by itself, and how long each answer stays up, in milliseconds.
const TOUR = [
	["stack", 8000],
	["experience", 8000],
	["interests", 4000],
	["contact", 4500],
	["snake", 13500], // The demo game, and time to read the score.
	["help", 4000],
	["clear", 500],
	["cole --can code", 1200],
	["work", 6500],
];
const INTRO = 7000;
const IDLE = 15000;

// Object.hasOwn and .at() would break this page in browsers from before 2022.
const isCommand = (name) => Object.prototype.hasOwnProperty.call(COMMANDS, name);
const CAN_CODE = /^cole\b.*\bcode$/;
const tint = (text) => {
	const name = text.trim().toLowerCase();
	return isCommand(name) || CAN_CODE.test(name) ? "known" : "unknown";
};

/**
 * A terminal that answers a few commands about Cole. It works through them by itself until the
 * visitor uses it. It starts again once they have left it alone for a while, unless they ran a
 * command, because it would replace the answer.
 */
export default function Terminal({ paused }) {
	const [lines, setLines] = useState([]);
	const [cleared, setCleared] = useState(false);
	const [game, setGame] = useState(0); // Counts up, so asking again starts a new one. 0 is no game.
	const [value, setValue] = useState("");
	const recall = useRef(0);
	const draft = useRef("");
	const played = useRef(false);
	const log = useRef(null);
	const input = useRef(null);
	const box = useRef(null);
	const [touring, setTouring] = useState(false); // The server cannot tell who wants reduced motion.
	const [seen, setSeen] = useState(false);
	const step = useRef(0);
	const hold = useRef(INTRO);
	const hovered = useRef(false);
	const used = useRef(0);
	const asked = useRef(false);
	const active = touring && seen && !paused;

	useEffect(() => {
		// Show the start of a long answer, not its end.
		if (!lines.length || !log.current) return;
		const entries = log.current.querySelectorAll(".entry");
		log.current.scrollTop = entries[entries.length - 1].offsetTop - 20;
		// Back to the prompt after a game, except on a touch screen, where that opens the keyboard.
		if (played.current && window.matchMedia("(hover: hover)").matches) input.current.focus({ preventScroll: true });
		played.current = false;
	}, [lines]);

	const answer = (typed, output) => setLines((all) => [...all, { typed, output }]);

	const run = (text) => {
		const typed = text.trim();
		const name = typed.toLowerCase();
		recall.current = 0;
		setValue("");
		if (!name) return;
		if (name === "clear") {
			setLines([]);
			setCleared(true);
		} else if (name === "snake") setGame((n) => n + 1);
		else if (isCommand(name)) answer(typed, React.createElement(COMMANDS[name]));
		else if (CAN_CODE.test(name)) answer(typed, <p className="yes">Yes.</p>);
		else answer(typed, <p>{typed}: command not found. Type help to see what works.</p>);
	};

	const runner = useRef(run);
	useEffect(() => {
		runner.current = run;
	});

	const takeOver = () => {
		used.current = Date.now();
		setTouring(false);
	};

	useEffect(() => {
		// The prompt works before this script has loaded, so someone may already be typing.
		const typed = input.current.value;
		if (typed) setValue(typed);
		used.current = Date.now();
		const busy = typed || box.current.contains(document.activeElement);
		setTouring(!busy && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
		const observer = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.3 });
		observer.observe(box.current);
		return () => observer.disconnect();
	}, []);

	useEffect(() => {
		if (!active) return;
		let timer = 0;
		const wait = (ms) => new Promise((done) => {
			timer = setTimeout(done, ms);
		});
		const tour = async () => {
			for (;;) {
				await wait(hold.current);
				// Never swap an answer while someone is pointing at it.
				while (hovered.current || document.hidden) await wait(400);
				const [text, stay] = TOUR[step.current];
				if (log.current) log.current.scrollTop = log.current.scrollHeight;
				for (let i = 1; i <= text.length; i++) {
					setValue(text.slice(0, i));
					await wait(75);
				}
				await wait(300);
				while (hovered.current || document.hidden) await wait(400);
				step.current = (step.current + 1) % TOUR.length;
				hold.current = stay;
				runner.current(text);
			}
		};
		tour();
		return () => {
			clearTimeout(timer); // The tour then waits for ever, and is thrown away.
			setValue("");
		};
	}, [active]);

	// Pick the tour up again, but not over a half-typed command, a game or anything in keyboard focus.
	useEffect(() => {
		if (touring || game || value || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		const timer = setInterval(() => {
			if (asked.current || hovered.current || Date.now() - used.current < IDLE || log.current?.contains(document.activeElement)) return;
			if (box.current.querySelector(":focus-visible")) return;
			hold.current = 0;
			setTouring(true);
		}, 1000);
		return () => clearInterval(timer);
	}, [touring, game, value]);

	const gameOver = (score) => {
		setGame(0);
		if (touring) {
			setCleared(true);
			setLines([{ typed: "snake", output: <p>It scored {score}. Your turn: type snake, or press snake below.</p> }]);
			return;
		}
		used.current = Date.now();
		answer("snake", <p>Game over. You scored {score}.</p>);
		played.current = true;
	};

	const pick = (name) => {
		const unsent = touring ? "" : value;
		takeOver();
		asked.current = true;
		if (name !== "snake") setGame(0);
		run(name);
		setValue(unsent);
	};

	const onKeyDown = (e) => {
		if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
		e.preventDefault();
		const next = Math.min(lines.length, Math.max(0, recall.current + (e.key === "ArrowUp" ? 1 : -1)));
		if (next === recall.current) return;
		if (!recall.current) draft.current = value;
		recall.current = next;
		setValue(recall.current ? lines[lines.length - recall.current].typed : draft.current);
	};

	const shown = game ? "snake" : lines.length ? lines[lines.length - 1].typed.toLowerCase() : cleared ? "" : "work";

	return (
		<div
			ref={box}
			className={lines.length ? "terminal" : "terminal fresh"}
			role="group"
			aria-label="A terminal about Cole"
			onFocus={(e) => {
				takeOver();
				if (touring && e.target.tagName !== "CANVAS") setGame(0);
			}}
			onKeyDown={() => {
				used.current = Date.now();
			}}
			onPointerEnter={(e) => {
				hovered.current = e.pointerType === "mouse";
			}}
			onPointerLeave={() => {
				hovered.current = false;
				used.current = Date.now();
			}}
		>
			<div className="terminal-bar" aria-hidden="true"><i /><i /><i /><span>cole — zsh</span></div>
			{game ? (
				<Snake key={game} onEnd={gameOver} demo={touring} held={!active} />
			) : (
				<div className="terminal-log" onPointerDown={takeOver} ref={log} role="log" aria-live={touring ? "off" : "polite"}>
					{!cleared && (
						<>
							<div className="entry intro-1">
								<p className="typed"><span className="known">cole --can code</span></p>
								<p className="yes">Yes.</p>
							</div>
							<div className="entry intro-2">
								<p className="typed"><span className="known">work</span></p>
								<Work />
							</div>
						</>
					)}
					{lines.map(({ typed, output }, i) => (
						<div className="entry" key={i}>
							<p className="typed"><span className={tint(typed)}>{typed}</span></p>
							{output}
						</div>
					))}
					<form
						className="typed"
						onSubmit={(e) => {
							e.preventDefault();
							if (value.trim()) asked.current = true;
							run(value);
						}}
					>
						<input
							ref={input}
							className={touring ? "known" : tint(value)}
							style={{ "--typed": value.length }}
							value={value}
							onChange={(e) => {
								takeOver();
								recall.current = 0; // An edited line is a new draft.
								setValue(e.target.value);
							}}
							onKeyDown={onKeyDown}
							aria-label="Type a command"
							placeholder="type help"
							autoComplete="off"
							autoCapitalize="none"
							autoCorrect="off"
							spellCheck={false}
							enterKeyHint="go"
							maxLength={60}
						/>
					</form>
				</div>
			)}
			<div className="terminal-buttons">
				{BUTTONS.map((name) => <button key={name} type="button" className={name === shown ? "on" : undefined} onClick={() => pick(name)}>{name}</button>)}
			</div>
		</div>
	);
}
