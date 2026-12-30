import React, { useCallback, useEffect, useRef } from "react";
import { useScrollFrame } from "../hooks/useScrollFrame.js";

const LIGHT = "#F0D9A4";
const SHADE = "#8F7238";
const BRASS = "#C8A45C";

const clock = new Intl.DateTimeFormat("en-CA", {
	timeZone: "America/Toronto",
	hour: "numeric",
	minute: "numeric",
	second: "numeric",
	day: "numeric",
	hourCycle: "h23",
});
const spoken = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", hour: "numeric", minute: "2-digit" });

function torontoTime() {
	const parts = {};
	for (const { type, value } of clock.formatToParts(new Date())) parts[type] = Number(value);
	return parts;
}

// Marks are dashes on a circle: `count` of them, each `width` units wide.
function Marks({ radius, length, count, width, colour }) {
	const dash = (width * count) / (2 * Math.PI * radius);
	return (
		<circle
			cx="200"
			cy="200"
			r={radius}
			fill="none"
			stroke={colour}
			strokeWidth={length}
			pathLength={count}
			strokeDasharray={`${dash.toFixed(4)} ${(1 - dash).toFixed(4)}`}
			strokeDashoffset={(dash / 2).toFixed(4)}
		/>
	);
}

function HourMarker({ hour }) {
	// Light falls from the top left, so markers on the far side swap faces.
	const [near, far] = hour >= 5 && hour <= 10 ? [SHADE, LIGHT] : [LIGHT, SHADE];
	return (hour === 0 ? [-5, 5] : [0]).map((x) => (
		<g key={x} transform={`rotate(${hour * 30} 200 200) translate(${x} 0)`}>
			<path d="M197 34h3v32h-3z" fill={near} />
			<path d="M200 34h3v32h-3z" fill={far} />
		</g>
	));
}

function Hand({ ref, tip, width, start }) {
	return (
		<g ref={ref} transform={`rotate(${start} 200 200)`}>
			<path d={`M200 ${tip}L${200 - width} 192L200 220z`} fill={LIGHT} />
			<path d={`M200 ${tip}L${200 + width} 192L200 220z`} fill={SHADE} />
		</g>
	);
}

/** A working watch: Toronto time and date, with a second hand that ticks eight times a second. */
export default function Dial({ paused }) {
	const face = useRef(null);
	const shine = useRef(null);
	const hour = useRef(null);
	const minute = useRef(null);
	const second = useRef(null);
	const date = useRef(null);

	// The prerendered page shows 10:10, as watch adverts do, until this runs.
	useEffect(() => {
		const set = () => {
			const t = torontoTime();
			const m = t.minute + t.second / 60;
			hour.current.setAttribute("transform", `rotate(${((t.hour % 12) + m / 60) * 30} 200 200)`);
			minute.current.setAttribute("transform", `rotate(${m * 6} 200 200)`);
			date.current.textContent = t.day;
			face.current.setAttribute("aria-label", `A watch dial showing ${spoken.format(new Date())} in Toronto`);
			return t.second * 1000 + (Date.now() % 1000);
		};
		// The second hand can fall out of step when the tab is hidden or the
		// computer sleeps, so line it up again whenever it is noticeably off.
		const sync = () => {
			if (document.hidden) return;
			const now = set();
			if (paused) return;
			for (const a of second.current.getAnimations?.() ?? []) {
				const off = Math.abs((a.currentTime % 60000) - now);
				if (Math.min(off, 60000 - off) > 200) a.currentTime = now;
			}
		};
		sync();
		const timer = setInterval(sync, 5000);
		document.addEventListener("visibilitychange", sync);
		return () => {
			clearInterval(timer);
			document.removeEventListener("visibilitychange", sync);
		};
	}, [paused]);

	// Turning one layer with a transform is cheap; redrawing the gradient is not.
	useScrollFrame(
		useCallback(({ x }) => {
			if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
			shine.current.style.transform = `rotate(${20 + x * 40 + window.scrollY / 22}deg)`;
		}, [])
	);

	return (
		<div className="dial">
			<i ref={shine} />
			<svg ref={face} viewBox="0 0 400 400" role="img" aria-label="A watch dial">
				<circle cx="200" cy="200" r="197" fill="none" stroke="#3a3f45" strokeWidth="2" />
				<circle cx="200" cy="200" r="191" fill="none" stroke="#22262a" strokeWidth="6" />
				<Marks radius={185} length={4} count={240} width={0.5} colour="#5d636a" />
				<Marks radius={183} length={8} count={60} width={1} colour="#9BA1A8" />
				<Marks radius={181.5} length={11} count={12} width={1.6} colour="#F2EEE6" />
				{/* The date window takes the place of the marker at 3. */}
				{[0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11].map((h) => (
					<HourMarker key={h} hour={h} />
				))}
				<g textAnchor="middle" fill="#F2EEE6">
					<text x="201" y="112" fontSize="20" fontWeight="600" letterSpacing="2.5">COLE</text>
					<text x="200" y="129" fontSize="10" fill={BRASS} letterSpacing=".6">Toronto</text>
					<g className="fine-print" fontSize="9" fill="#9BA1A8">
						<text x="200" y="284">Full-Stack</text>
						<text x="200" y="297">Software Developer</text>
					</g>
				</g>
				<rect x="333" y="188" width="31" height="24" rx="1.5" fill="#F2EEE6" stroke={BRASS} strokeWidth="1.6" />
				<text ref={date} x="348.5" y="206.5" textAnchor="middle" fontSize="17" fontWeight="600" fill="#101214" suppressHydrationWarning />
				<g className="hands">
					<Hand ref={hour} tip={84} width={8} start={305} />
					<Hand ref={minute} tip={28} width={6} start={60} />
				</g>
				<g className="hands">
					<g ref={second} className="second-hand">
						<path d="M200 246V20" stroke="#E6CB8D" strokeWidth="1.3" />
						<circle cx="200" cy="236" r="6" fill="#E6CB8D" />
					</g>
				</g>
				<circle cx="200" cy="200" r="5.5" fill={BRASS} />
				<circle cx="200" cy="200" r="2" fill="#101214" />
			</svg>
		</div>
	);
}
