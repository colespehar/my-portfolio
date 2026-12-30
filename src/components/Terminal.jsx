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
const BUTTONS = ["work", "stack", "interests", "snake", "contact"];

const CAN_CODE = /^cole\b.*\bcode$/;
const tint = (text) => {
	const name = text.trim().toLowerCase();
	return Object.hasOwn(COMMANDS, name) || CAN_CODE.test(name) ? "known" : "unknown";
};

/** A terminal that answers a few commands about Cole. The first two are already typed. */
export default function Terminal() {
	const [lines, setLines] = useState([]);
	const [cleared, setCleared] = useState(false);
	const [game, setGame] = useState(0); // Counts up, so asking again starts a new one. 0 is no game.
	const [value, setValue] = useState("");
	const recall = useRef(0);
	const played = useRef(false);
	const log = useRef(null);
	const input = useRef(null);

	useEffect(() => {
		// Show the start of a long answer, not its end.
		if (!lines.length || !log.current) return;
		log.current.scrollTop = [...log.current.querySelectorAll(".entry")].at(-1).offsetTop - 20;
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
		else if (Object.hasOwn(COMMANDS, name)) answer(typed, React.createElement(COMMANDS[name]));
		else if (CAN_CODE.test(name)) answer(typed, <p className="yes">Yes.</p>);
		else answer(typed, <p>{typed}: command not found. Type help to see what works.</p>);
	};

	const gameOver = (score) => {
		setGame(0);
		answer("snake", <p>Game over. You scored {score}.</p>);
		played.current = true;
	};

	const pick = (name) => {
		if (name !== "snake") setGame(0);
		run(name);
	};

	const onKeyDown = (e) => {
		if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
		e.preventDefault();
		const next = Math.min(lines.length, Math.max(0, recall.current + (e.key === "ArrowUp" ? 1 : -1)));
		if (next === recall.current) return;
		recall.current = next;
		setValue(recall.current ? lines.at(-recall.current).typed : "");
	};

	return (
		<div className={lines.length ? "terminal" : "terminal fresh"} role="group" aria-label="A terminal about Cole">
			<div className="terminal-bar" aria-hidden="true"><i /><i /><i /><span>cole — zsh</span></div>
			{game ? (
				<Snake key={game} onEnd={gameOver} />
			) : (
				<div className="terminal-log" ref={log} role="log">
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
							run(value);
						}}
					>
						<input
							ref={input}
							className={tint(value)}
							value={value}
							onChange={(e) => setValue(e.target.value)}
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
				{BUTTONS.map((name) => <button key={name} type="button" onClick={() => pick(name)}>{name}</button>)}
			</div>
		</div>
	);
}
