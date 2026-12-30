import React, { useEffect, useRef } from "react";

const ITEMS = [
	["Laptop", "M5 5h16v11H5zM2 20h22"],
	["Monitor", "M3 4h20v13H3zM13 17v4M8 21h10"],
	["Keyboard", "M2 8h22v11H2zM6 12h1M11 12h1M16 12h1M20 12h1M8 16h10"],
	["Mouse", "M8 9a5 5 0 0 1 10 0v7a5 5 0 0 1-10 0zM13 4v6"],
	["Software", "M3 4h20v17H3zM3 9h20M8 14l-2 2 2 2M17 14l2 2-2 2"],
];
const DIGITS = [0, 1, 2, 3, 4, 5];
const TICKS = Array.from({ length: 59 }, (_, i) => i);
const BRASS = "#C8A45C";

function Inventory() {
	return (
		<svg
			viewBox="0 0 480 312"
			role="img"
			aria-label="A drawing of one person linked to a laptop, monitor, keyboard, mouse and software, above a record of every change"
		>
			{ITEMS.map(([name], i) => (
				<path key={name} d={`M92 120C135 120 125 ${24 + i * 48} 170 ${24 + i * 48}`} fill="none" stroke="#6b727a" />
			))}
			<circle cx="56" cy="120" r="36" fill="#14181b" stroke={BRASS} strokeWidth="2" />
			<path
				d="M65 110a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM39 138c2-20 32-20 34 0"
				fill="none"
				stroke="#E6CB8D"
				strokeWidth="2"
				strokeLinecap="round"
			/>
			{ITEMS.map(([name, icon], i) => (
				<g key={name} transform={`translate(170 ${4 + i * 48})`}>
					<rect width="302" height="40" rx="9" fill="#14181b" stroke={i ? "#4a5057" : BRASS} />
					<path
						transform="translate(14 8)"
						d={icon}
						fill="none"
						stroke={i ? "#A3A9B0" : "#E6CB8D"}
						strokeWidth="1.6"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
					<text className="item" x="54" y="26" fill="#F2EEE6">{name}</text>
					{/* Stands in for a serial number. */}
					{DIGITS.map((d) => (
						<rect key={d} x={200 + d * 15} y="17" width="10" height="6" rx="2" fill={i ? "#4a5057" : BRASS} />
					))}
				</g>
			))}
			<text className="caption" x="8" y="278" fill="#A3A9B0">Every change on record</text>
			{TICKS.map((t) => (
				<path
					key={t}
					d={`M${8 + t * 8} 308v${t % 5 ? -8 : -14}`}
					stroke={t === 41 ? BRASS : t % 5 ? "#4a5057" : "#8b9198"}
					strokeWidth={t === 41 ? 3 : 1}
				/>
			))}
		</svg>
	);
}

function Portal() {
	return (
		<svg viewBox="0 0 480 170" role="img" aria-label="IT, HR and finance all lead to one support portal">
			<path d="M116 25C230 25 220 85 312 85M116 85H312M116 145C230 145 220 85 312 85" fill="none" stroke="#6b727a" />
			{["IT", "HR", "Finance"].map((team, i) => (
				<g key={team} transform={`translate(20 ${6 + i * 60})`}>
					<rect width="96" height="38" rx="19" fill="#14181b" stroke="#A3A9B0" />
					<text x="48" y="26" textAnchor="middle" fill="#F2EEE6">{team}</text>
				</g>
			))}
			<rect x="312" y="52" width="148" height="66" rx="12" fill="#14181b" stroke={BRASS} strokeWidth="2" />
			<text x="386" y="92" textAnchor="middle" fill="#E6CB8D" fontWeight="600">One Portal</text>
		</svg>
	);
}

function Pipeline() {
	const svg = useRef(null);

	// Off screen, the moving dot would still cost work on every frame.
	useEffect(() => {
		const seen = new IntersectionObserver(([entry]) => entry.target.classList.toggle("offscreen", !entry.isIntersecting));
		seen.observe(svg.current);
		return () => seen.disconnect();
	}, []);

	return (
		<svg ref={svg} viewBox="0 0 480 130" role="img" aria-label="Trade data is checked, then sent to the dashboards">
			<path d="M60 70H420" stroke="#6b727a" />
			<circle cx="60" cy="70" r="13" fill="#14181b" stroke="#F2EEE6" strokeWidth="1.5" />
			<circle cx="420" cy="70" r="13" fill="#14181b" stroke="#F2EEE6" strokeWidth="1.5" />
			<circle cx="240" cy="70" r="25" fill="#14181b" stroke={BRASS} strokeWidth="2" />
			<path d="M230 70l7 8 14-16" fill="none" stroke={BRASS} strokeWidth="2.5" />
			<circle className="parcel" r="4" fill={BRASS} />
			<g fill="#A3A9B0" textAnchor="middle">
				<text x="60" y="118">Trade Data</text>
				<text x="240" y="118">Checked</text>
				<text x="420" y="118">Dashboards</text>
			</g>
		</svg>
	);
}

const DRAWINGS = { inventory: Inventory, portal: Portal, pipeline: Pipeline };

export default function Drawing({ name }) {
	const Shape = DRAWINGS[name];
	return (
		<div className={`drawing drawing-${name}`}>
			<Shape />
		</div>
	);
}
