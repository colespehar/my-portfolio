import React, { useState } from "react";
import Drawing from "./Drawings.jsx";
import { SELECTED } from "../data/projects.js";

/** The headline beside four real projects. Pointing at one shows its picture. */
export default function Hero() {
	const [wanted, setWanted] = useState(0);
	const [asked, setAsked] = useState([0]);
	const [ready, setReady] = useState([0]);
	const [shown, setShown] = useState(0);

	// Only the first picture loads with the page. The rest load when asked for,
	// and the current one stays up until the next can be shown.
	const preview = (i) => {
		setWanted(i);
		if (!asked.includes(i)) setAsked([...asked, i]);
		if (ready.includes(i) || SELECTED[i].drawing) setShown(i);
	};
	const loaded = (i) => {
		setReady((list) => [...list, i]);
		if (i === wanted) setShown(i);
	};

	return (
		<div className="wrap hero" id="hero">
			<div>
				{/* Screen readers get the corrected version. */}
				<h1 aria-label="cole can code.">
					<span aria-hidden="true">cole</span>
					<span aria-hidden="true">
						can
						<span className="struck">
							’t
							<svg viewBox="0 0 100 100" preserveAspectRatio="none">
								<path pathLength="1" vectorEffect="non-scaling-stroke" d="M4 34L92 20L10 56L96 46L14 78L98 68" />
							</svg>
						</span>
					</span>
					<span aria-hidden="true">code.</span>
				</h1>
				<p>
					I’m a Full-Stack Software Developer in Toronto. I build tools that make complicated data easy to use,
					mostly in React, Next.js, Node.js, Supabase and AWS.
				</p>
				<div className="actions">
					<a className="button" href="#work">See My Work</a>
					<a className="link" href="#contact">Get in Touch</a>
				</div>
			</div>
			<div className="selected">
				<div className="selected-picture">
					{SELECTED.map(({ id, image, drawing }, i) =>
						asked.includes(i) && (
							<div key={id} className={`selected-${id}${shown === i ? " shown" : ""}`} aria-hidden={shown !== i}>
								{drawing ? (
									<Drawing name={drawing} />
								) : (
									<img {...image} sizes="(max-width: 900px) 94vw, 677px" fetchPriority={i ? undefined : "high"} onLoad={() => loaded(i)} />
								)}
							</div>
						)
					)}
				</div>
				<nav aria-label="Selected work">
					{SELECTED.map(({ id, title, note, href }, i) => (
						<a
							key={id}
							href={href}
							className={shown === i ? "shown" : undefined}
							onPointerEnter={(e) => e.pointerType === "mouse" && preview(i)}
							onFocus={(e) => e.target.matches(":focus-visible") && preview(i)}
						>
							<b>{title}</b>
							<span>{note}</span>
						</a>
					))}
				</nav>
			</div>
		</div>
	);
}
