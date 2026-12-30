import React, { useCallback, useEffect, useRef } from "react";
import MotionToggle from "./MotionToggle.jsx";
import { useAnimation } from "../hooks/useAnimation.js";

const HOBBIES = [
	["cycling", "Cycling"],
	["golf", "Golf"],
	["watch", "Watches"],
];
// A moment when the golf ball is in view, for visitors who see them still.
const STILL = 0.62;

export default function Interests() {
	const list = useRef(null);
	const players = useRef([]);
	const [paused, setPaused] = useAnimation(
		list,
		useCallback((seconds) => players.current.forEach((player) => player.show(STILL + seconds)), [])
	);

	useEffect(() => {
		let gone = false;
		const near = new IntersectionObserver(
			async ([entry]) => {
				if (!entry.isIntersecting) return;
				near.disconnect();
				// Without the player the labels still say it all.
				const player = await import("../utils/hobbyPlayer.js").catch(() => null);
				if (gone || !player) return;
				players.current = HOBBIES.map(([id], i) => player.load(id, list.current.children[i].firstChild));
				players.current.forEach((player) => player.show(STILL));
			},
			{ rootMargin: "600px" }
		);
		near.observe(list.current);
		return () => {
			gone = true;
			near.disconnect();
			players.current.forEach((player) => player.destroy());
			players.current = [];
		};
	}, []);

	return (
		<div className="interests" id="interests">
			<div>
				<h3>Away From the Keyboard</h3>
				<p>I’m usually cycling, golfing or busy with watches: collecting, wearing, building and reading about them.</p>
				<MotionToggle paused={paused} onChange={setPaused} label="the interests animations" />
			</div>
			<ul ref={list}>
				{HOBBIES.map(([id, label]) => <li key={id}><div className={id} aria-hidden="true" />{label}</li>)}
			</ul>
		</div>
	);
}
