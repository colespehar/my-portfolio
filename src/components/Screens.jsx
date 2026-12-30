import React, { useCallback, useRef } from "react";
import MotionToggle from "./MotionToggle.jsx";
import { useAnimation } from "../hooks/useAnimation.js";

// A recording is one picture holding 80 frames, 10 to a row.
const FRAMES = 80;
const COLUMNS = 10;
const PER_SECOND = 10;

/** The arcade's screens. Each shows a still until its recording has loaded. */
export default function Screens({ list }) {
	const root = useRef(null);
	const shown = useRef(-1);

	const [paused, setPaused] = useAnimation(
		root,
		useCallback((seconds) => {
			const n = Math.floor(seconds * PER_SECOND) % FRAMES;
			if (n === shown.current) return;
			shown.current = n;
			for (const canvas of root.current.querySelectorAll("canvas")) {
				const sheet = (canvas.sheet ??= Object.assign(new Image(), { src: canvas.dataset.src }));
				if (!sheet.complete || !sheet.naturalWidth) continue;
				const w = sheet.naturalWidth / COLUMNS;
				const h = sheet.naturalHeight / (FRAMES / COLUMNS);
				const context = canvas.getContext("2d");
				context.imageSmoothingEnabled = false;
				context.drawImage(sheet, (n % COLUMNS) * w, Math.floor(n / COLUMNS) * h, w, h, 0, 0, 64, 128);
			}
		}, [])
	);

	return (
		<div ref={root} className="moving">
			<MotionToggle paused={paused} onChange={setPaused} label="the arcade screens" />
			<ul className="screens">
				{list.map(([still, name, recording]) => (
					<li key={name}>
						<div className="screen">
							<img src={still} alt="" width="64" height="128" loading="lazy" />
							{recording && <canvas data-src={recording} width="64" height="128" aria-hidden="true" />}
						</div>
						<span>{name}</span>
					</li>
				))}
			</ul>
		</div>
	);
}
