import React, { useEffect, useRef } from "react";

const clock = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", hour: "numeric", minute: "numeric", hourCycle: "h23" });

function Bicycle() {
	return (
		<svg viewBox="0 0 160 100" aria-hidden="true">
			<circle cx="34" cy="66" r="28" />
			<circle cx="126" cy="66" r="28" />
			<path d="M34 66L56 28H106L74 66zM52 20L74 66M44 20H60" />
			<path d="M126 66L103 18H116Q123 18 121 25" />
			<circle className="lit" cx="74" cy="66" r="6" />
		</svg>
	);
}

function Golf() {
	return (
		<svg viewBox="0 0 160 100" aria-hidden="true">
			<path d="M4 94C40 78 118 78 156 94" />
			<path d="M112 83V8" />
			<path className="lit" d="M112 9L80 20L112 31" />
			<ellipse cx="112" cy="84" rx="9" ry="2.5" />
			<circle cx="44" cy="78" r="5" />
		</svg>
	);
}

/** Its hands show the time in Toronto. */
function Watch() {
	const hour = useRef(null);
	const minute = useRef(null);

	// The prerendered page shows 10:10 until this runs.
	useEffect(() => {
		const set = () => {
			const part = Object.fromEntries(clock.formatToParts(new Date()).map((p) => [p.type, Number(p.value)]));
			hour.current.setAttribute("transform", `rotate(${(part.hour % 12) * 30 + part.minute / 2} 80 50)`);
			minute.current.setAttribute("transform", `rotate(${part.minute * 6} 80 50)`);
		};
		set();
		const timer = setInterval(set, 5000);
		return () => clearInterval(timer);
	}, []);

	return (
		<svg viewBox="0 0 160 100" aria-hidden="true">
			<path d="M66 23L69 2H91L94 23M66 77L69 98H91L94 77M110 47H114V53H110" />
			<circle cx="80" cy="50" r="30" />
			<path d="M80 25V29M80 71V75M55 50H59M101 50H105" />
			<path ref={hour} className="lit" d="M80 50V36" transform="rotate(305 80 50)" />
			<path ref={minute} className="lit" d="M80 50V30" transform="rotate(60 80 50)" />
		</svg>
	);
}

export default function Interests() {
	return (
		<div className="interests">
			<div>
				<h3>Away From the Keyboard</h3>
				<p>I’m usually cycling, golfing or busy with watches: collecting, wearing, building and reading about them.</p>
			</div>
			<ul>
				<li><Bicycle />Cycling</li>
				<li><Golf />Golf</li>
				<li><Watch />Watches</li>
			</ul>
		</div>
	);
}
