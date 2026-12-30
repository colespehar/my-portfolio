import React, { useCallback, useEffect, useRef, useState } from "react";
import { useScrollFrame } from "../hooks/useScrollFrame.js";
import water from "../assets/watch/water.webp";
import brushed from "../assets/watch/brushed.webp";

// Every drawing here has the centre of the dial at 0,0. The bezel
// is 386 units across, the whole watch 424 by 682.
const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const TEETH = 30;

const clock = new Intl.DateTimeFormat("en-CA", {
	timeZone: "America/Toronto",
	hour: "numeric",
	minute: "numeric",
	second: "numeric",
	hourCycle: "h23",
});
const spoken = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", hour: "numeric", minute: "2-digit" });

function torontoTime() {
	const parts = {};
	for (const { type, value } of clock.formatToParts(new Date())) parts[type] = Number(value);
	return parts;
}

const polar = (r, deg) => {
	const a = (deg * Math.PI) / 180;
	return `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`;
};

function toothed(tip, root) {
	const step = 360 / TEETH;
	let d = "";
	for (let i = 0; i < TEETH; i++) {
		const at = i * step;
		d += `${i ? "L" : "M"}${polar(tip, at - 4.5)}A${tip} ${tip} 0 0 1 ${polar(tip, at + 4.5)}L${polar(root, at + 5.1)}A${root} ${root} 0 0 1 ${polar(root, at + step - 5.1)}`;
	}
	return `${d}z`;
}
const TOOTHED = toothed(192, 184.6);

/* ---------- Case and bracelet ---------- */

function Gradient({ id, stops, across, ...rest }) {
	return (
		<linearGradient id={id} x1="0" y1="0" x2={across ? 1 : 0} y2={across ? 0 : 1} {...rest}>
			{stops.map(([offset, colour, opacity]) => (
				<stop key={offset} offset={offset} stopColor={colour} stopOpacity={opacity} />
			))}
		</linearGradient>
	);
}

// Each link: top, bottom, half width at the top and at the bottom, gradient.
const SIDE_LINKS = [
	[-314, -301.5, 75, 80, "roll"],
	[-297, -265, 81, 86.5, "linkA"],
	[-254.5, -212.5, 88, 93.5, "linkA"],
	[232, 291, 93, 89, "linkB"],
	[306, 350, 88, 83.5, "linkC"],
];
const MID_LINKS = [
	[-314, -283, 43, 43.5, "midA"],
	[-278, -235.5, 43.5, 44.5, "midA"],
	[-226, -150, 45, 46.5, "midA"],
	[150, 248.5, 46.5, 46, "midB"],
	[261.5, 322, 46, 46, "midC"],
	[333.5, 362, 45.5, 45, "midD"],
];

function Bracelet() {
	return (
		<>
			{/* The dark between the links. */}
			<path d="M-74 -314.5H74Q80 -309 82 -298L95 -209V-150H-95V-209L-82 -298Q-80 -309 -74 -314.5z" fill="#101f33" />
			<path d="M-95 150V230L-82.5 352Q-81 362 -76 363.5H76Q81 362 82.5 352L95 230V150z" fill="#0c1524" />
			{SIDE_LINKS.map(([top, bottom, a, b, fill]) =>
				[-1, 1].map((s) => (
					<g key={`${top}${s}`}>
						<path d={`M${s * 45} ${top}H${s * a}L${s * b} ${bottom}H${s * 46}z`} fill={`url(#w-${fill})`} />
						<path d={`M${s * 45} ${top + 0.7}H${s * (a - 0.5)}`} stroke="#fff" strokeOpacity={top < 0 ? 0.85 : 0.45} strokeWidth="1.3" />
						<path d={`M${s * (a - 2.4)} ${top}L${s * (b - 2.4)} ${bottom}`} stroke={s < 0 ? "#fff" : "#1b2a40"} strokeOpacity={top < 0 ? 0.65 : 0.4} strokeWidth="1" />
						<path d={`M${s * 46} ${bottom - 0.6}H${s * (b - 0.3)}`} stroke="#0c1a2e" strokeOpacity=".55" strokeWidth="1.2" />
					</g>
				))
			)}
			{/* The last row turning away from view. */}
			{[-1, 1].map((s) => (
				<path key={s} d={`M${s * 45.5} 354H${s * 82.5}Q${s * 81} 362 ${s * 76} 363.5H${s * 45}z`} fill="url(#w-midD)" />
			))}
			{/* The end links that meet the case. */}
			{[-1, 1].map((s) => (
				<g key={s}>
					<path d={`M${s * 46} -209H${s * 96.5}V-120H${s * 46}z`} fill="url(#w-endA)" />
					<path d={`M${s * 46} -208.3H${s * 96}`} stroke="#fff" strokeOpacity=".8" strokeWidth="1.3" />
					<path d={`M${s * 46.5} 150V227H${s * 98}V120z`} fill="url(#w-endB)" />
					<path d={`M${s * 46.5} 224H${s * 98}`} stroke="#0f1a2b" strokeWidth="4" />
				</g>
			))}
			{MID_LINKS.map(([top, bottom, a, b, fill]) => (
				<g key={top}>
					<path d={`M${-a} ${top}H${a}L${b} ${bottom}H${-b}z`} fill={`url(#w-${fill})`} />
					{/* Polished strips down both edges. */}
					<path d={`M${-a} ${top}H-32V${bottom}H${-b}zM32 ${top}H${a}L${b} ${bottom}H32z`} fill="#fff" fillOpacity={top < 0 ? 0.22 : 0.1} />
					<path d={`M-32 ${top}V${bottom}M32 ${top}V${bottom}`} stroke="#0e1b30" strokeOpacity=".65" strokeWidth=".9" />
					<path d={`M-31 ${top}V${bottom}M33 ${top}V${bottom}`} stroke="#fff" strokeOpacity={top < 0 ? 0.5 : 0.18} strokeWidth=".7" />
					<path d={`M${-a} ${top}L${-b} ${bottom}M${a} ${top}L${b} ${bottom}`} stroke="#0e1b30" strokeOpacity=".75" strokeWidth="1.2" />
					<path d={`M${-a} ${top + 0.7}H${a}`} stroke="#fff" strokeOpacity={top < 0 ? 0.85 : 0.5} strokeWidth="1.3" />
				</g>
			))}
		</>
	);
}

const METAL =
	"M-74 -314.5H74Q80 -309 82 -298L94 -210L121 -199.5L190 -57L196 -30V34L175 101L122 222L98 230L82.5 352Q81 362 76 363.5H-76Q-81 362 -82.5 352L-98 230L-124 221.5L-168 101L-180 0L-159 -109L-120 -199.5L-95 -209.5L-82 -298Q-80 -309 -74 -314.5z";

function Case() {
	return (
		<>
			{/* Crown, with its flutes catching the light in bands. */}
			<path d="M190 -30H200V33H190z" fill="url(#w-crown)" />
			<path d="M198 -27H216Q221.5 -26 222 -20V23Q221.5 29 216 30H198z" fill="url(#w-crown)" />
			<path d="M217 -26.5Q221.5 -25 222 -20V23Q221.5 28 217 29.5z" fill="#0c1a30" fillOpacity=".4" />
			<path d="M199 -19.5H221M199 -9H222M199 12H222M199 22.5H221" stroke="#13233c" strokeOpacity=".55" strokeWidth="1.1" />
			<path d="M199 -18H221M199 -7.5H222M199 13.5H222" stroke="#fff" strokeOpacity=".55" strokeWidth=".9" />
			<path d="M198.5 -27V30" stroke="#0c1a30" strokeOpacity=".7" strokeWidth="1.4" />

			{/* The case is four lugs; the bezel hides the rest. */}
			<path d="M-95 -209.5L-120 -199.5L-159 -109L-184 0L-168 101L-124 221.5L-98 230.5L-97 130L-150 0L-97 -130z" fill="url(#w-left)" />
			<path d="M95 -209.5L121 -199.5L190 -57L196 -30V34L175 101L122 222L98 230.5L97 130L150 0L97 -130z" fill="url(#w-right)" />
			{/* Mirror-polished bevels along the outside of the lugs. */}
			<path d="M-120 -199.5L-159 -109L-184 -10L-172 -60L-152 -112L-116 -195z" fill="#fff" fillOpacity=".9" />
			<path d="M-168 101L-124 221.5L-120.5 217L-158 108z" fill="#d5dbe4" fillOpacity=".85" />
			<path d="M121 -199.5L190 -57L196 -30V0L186 -46L117 -194z" fill="#fbfcff" />
			<path d="M121 -199.5L190 -57L196 -30" fill="none" stroke="#56657c" strokeWidth=".9" />
			<path d="M196 34L175 101L122 222L118 217L168 104L188 40z" fill="url(#w-bevel)" />
			{/* Lug tips. */}
			<path d="M-95 -209.5L-120 -199.5L-117 -194L-95 -203z" fill="#eef1f5" />
			<path d="M95 -209.5L121 -199.5L117 -194L96 -203z" fill="#f7f8fa" />
			<path d="M-98 230.5L-124 221.5L-120 214L-98 222.5z" fill="#c3c3c9" />
			<path d="M98 230.5L122 222L118 212L99 222z" fill="#d8d3d4" />
			{/* Where the bracelet meets the case. */}
			<path d="M-96 -207L-97.5 -150L-99 -165zM-98.5 228L-98 140L-105 165z" stroke="#0e1b30" strokeWidth="1.6" fill="#0e1b30" />
			<path d="M96.5 -207L97.5 -140M98.5 228L98 140" stroke="#0e1b30" strokeWidth="1.8" />
		</>
	);
}

function Body() {
	return (
		<svg viewBox="-198 -316 424 682" aria-hidden="true">
			<defs>
				<Gradient id="w-roll" stops={[[0, "#9aa4b2"], [0.35, "#f4f3f1"], [1, "#b9bdc4"]]} />
				<Gradient id="w-linkA" stops={[[0, "#8b95a4"], [0.3, "#aab0b9"], [0.62, "#d6d5d4"], [0.88, "#f3f1ee"], [1, "#b4bac3"]]} />
				<Gradient id="w-midA" stops={[[0, "#8d95a1"], [0.3, "#a9aeb6"], [0.6, "#d9d8d6"], [0.8, "#f6f3ef"], [1, "#a6adb8"]]} />
				<Gradient id="w-endA" stops={[[0, "#a4abb5"], [0.3, "#b9bdc4"], [0.62, "#f1eeea"], [1, "#c9ccd1"]]} />
				<Gradient id="w-endB" stops={[[0, "#b9b7ba"], [0.35, "#8d93a0"], [0.62, "#76808f"], [0.85, "#c0bdbd"], [1, "#5c6678"]]} />
				<Gradient id="w-linkB" stops={[[0, "#b4b6bd"], [0.4, "#8f96a3"], [0.8, "#667083"], [1, "#4a556a"]]} />
				<Gradient id="w-linkC" stops={[[0, "#a3a5ae"], [0.4, "#7b8290"], [1, "#333e52"]]} />
				<Gradient id="w-midB" stops={[[0, "#8b909c"], [0.5, "#b1b0b5"], [0.72, "#7c8493"], [1, "#343f55"]]} />
				<Gradient id="w-midC" stops={[[0, "#8d94a1"], [0.3, "#a2a3ab"], [0.65, "#687182"], [1, "#2c374c"]]} />
				<Gradient id="w-midD" stops={[[0, "#8a909c"], [0.45, "#5d6677"], [1, "#1d273a"]]} />
				<Gradient id="w-left" stops={[[0, "#c3c6cb"], [0.16, "#eceae7"], [0.4, "#c2c6cd"], [0.7, "#707c8f"], [0.88, "#868e9c"], [1, "#aaacb3"]]} />
				<Gradient id="w-right" stops={[[0, "#c8cacd"], [0.18, "#d9d8d6"], [0.42, "#98a3b2"], [0.68, "#35455f"], [0.85, "#7d8493"], [1, "#c5c1c3"]]} />
				<Gradient id="w-bevel" stops={[[0, "#9fb0c6"], [0.35, "#23344f"], [0.75, "#46556d"], [1, "#a9adb7"]]} />
				<Gradient id="w-crown" stops={[[0, "#8d98a8"], [0.1, "#f7f8fa"], [0.24, "#a9b3c1"], [0.42, "#e9edf2"], [0.56, "#4c5f7c"], [0.7, "#b9c4d3"], [0.84, "#3a4a64"], [1, "#101d33"]]} />
				<linearGradient id="w-steel" gradientUnits="userSpaceOnUse" x1="-120" y1="-150" x2="120" y2="150">
					<stop offset="0" stopColor="#f3f2f0" />
					<stop offset=".45" stopColor="#c4c8ce" />
					<stop offset=".75" stopColor="#7d8796" />
					<stop offset="1" stopColor="#5b667a" />
				</linearGradient>
				<linearGradient id="w-ceramic" gradientUnits="userSpaceOnUse" x1="-120" y1="-140" x2="90" y2="150">
					<stop offset="0" stopColor="#2a6192" />
					<stop offset=".3" stopColor="#0a3c69" />
					<stop offset=".62" stopColor="#03284b" />
					<stop offset="1" stopColor="#020f20" />
				</linearGradient>
				<pattern id="w-brushed" patternUnits="userSpaceOnUse" width="160" height="160">
					<image href={brushed} width="160" height="160" preserveAspectRatio="none" />
				</pattern>
				<radialGradient id="w-under" gradientUnits="userSpaceOnUse" cx="3" cy="6" r="206">
					<stop offset=".9" stopColor="#050f20" stopOpacity=".75" />
					<stop offset="1" stopColor="#050f20" stopOpacity="0" />
				</radialGradient>
				<clipPath id="w-metal"><path d={METAL} /></clipPath>
			</defs>
			<Bracelet />
			<Case />
			<g clipPath="url(#w-metal)">
				<path d={METAL} fill="url(#w-brushed)" opacity=".2" />
				{/* The bezel’s shadow on the case. */}
				<circle cx="3" cy="6" r="206" fill="url(#w-under)" />
			</g>
			<circle r="188" fill="#22324a" />
			<circle r="187" fill="url(#w-steel)" opacity=".5" />
			<circle r="182.5" fill="#0a1528" />
			<circle r="181" fill="url(#w-ceramic)" />
			<circle r="180.3" fill="none" stroke="#a9c8ee" strokeOpacity=".32" strokeWidth=".9" />
		</svg>
	);
}

/* ---------- Bezel ---------- */

// Squared, open numerals, drawn as strokes in a box 20 wide and 16 high.
const DIGIT = {
	0: "M6 0H14Q20 0 20 6V10Q20 16 14 16H6Q0 16 0 10V6Q0 0 6 0z",
	1: "M0 3.5L5 0V16",
	2: "M0 0H12Q18 0 18 4.5Q18 8 13 8.5L5 9.5Q0 10.5 0 16H18.5",
	3: "M0 0H12Q18 0 18 4Q18 7.8 12 7.8H5M12 7.8Q18.5 7.8 18.5 12Q18.5 16 12 16H0",
	4: "M12 16V0L0 11.5H18",
	5: "M17 0H2V6.5H12Q18.5 6.5 18.5 11.2Q18.5 16 12 16H0",
};
const NUMERALS = [
	[10, "1", 5],
	[20, "2", 18.5],
	[30, "3", 18.5],
	[40, "4", 18],
	[50, "5", 18.5],
];

/** The steel edge and the printing: everything that turns. */
function BezelPrint() {
	const dots = [];
	for (let m = 0; m < 60; m++) if (m % 5) dots.push(m);
	return (
		<svg viewBox="-193 -193 386 386" aria-hidden="true">
			<path d={`${TOOTHED}M0 -181.5A181.5 181.5 0 1 0 0 181.5A181.5 181.5 0 1 0 0 -181.5z`} fillRule="evenodd" fill="#c9ccd1" stroke="#38465c" strokeOpacity=".8" strokeWidth=".9" />
			<g fill="#f4f7fb">
				{dots.map((m) => (
					<rect key={m} x="-1.7" y="-150" width="3.4" height="3.4" transform={`rotate(${m * 6})`} />
				))}
				{[5, 15, 25, 35, 45, 55].map((m) => (
					<rect key={m} x="-2.7" y="-174.5" width="5.4" height="26.5" transform={`rotate(${m * 6})`} />
				))}
				<path d="M-18.5 -174.5H18.5Q21.5 -174.5 20 -171.5L6.5 -149.5Q5.5 -148 3.5 -148H-3.5Q-5.5 -148 -6.5 -149.5L-20 -171.5Q-21.5 -174.5 -18.5 -174.5z" />
				<circle cy="-164" r="8.3" stroke="#123a69" strokeWidth="3" />
			</g>
			<g fill="none" stroke="#f4f7fb" strokeWidth="3.5" strokeLinejoin="round">
				{NUMERALS.map(([m, digit, width]) => (
					<g key={m} transform={`rotate(${m * 6}) translate(${-(width + 26) / 2} -170.5)`}>
						<path d={DIGIT[digit]} />
						<path d={DIGIT[0]} transform={`translate(${width + 6} 0)`} />
						<path d={`M${(width + 26) / 2 - 4} 21.2h8v1.5l-4 3.8l-4 -3.8z`} fill="#f4f7fb" stroke="none" />
					</g>
				))}
			</g>
		</svg>
	);
}

/* ---------- Dial ---------- */

function Block({ hour }) {
	const big = hour % 3 === 0;
	const [w, out, inn] = big ? [9, 119, 83] : [7.4, 115.5, 85];
	return (
		<g transform={`rotate(${hour * 30})`}>
			<Bevel w={w} out={out} inn={inn} turn={hour * 30} />
		</g>
	);
}

// A raised block: four sloping sides around a flat of lume. The sides are lit by
// where they end up facing, not by where they are on the block.
function Bevel({ w, out, inn, turn }) {
	const b = 2.6;
	const light = (facing) => {
		const lit = Math.cos(((facing + turn + 45) * Math.PI) / 180);
		return lit > 0.5 ? "#f3f5f7" : lit > -0.2 ? "#b4b7bb" : lit > -0.75 ? "#85888e" : "#5d6169";
	};
	return (
		<>
			<path d={`M${-w} ${-out}H${w}L${w - b} ${-out + b}H${-w + b}z`} fill={light(0)} />
			<path d={`M${w} ${-out}V${-inn}L${w - b} ${-inn - b}V${-out + b}z`} fill={light(90)} />
			<path d={`M${-w} ${-inn}H${w}L${w - b} ${-inn - b}H${-w + b}z`} fill={light(180)} />
			<path d={`M${-w} ${-out}V${-inn}L${-w + b} ${-inn - b}V${-out + b}z`} fill={light(270)} />
			<rect x={-w + b} y={-out + b} width={2 * (w - b)} height={out - inn - 2 * b} fill="#f1f3f2" stroke="#8d9198" strokeWidth=".6" />
		</>
	);
}

function Face() {
	return (
		<svg viewBox="-145 -145 290 290" aria-hidden="true">
			<defs>
				<linearGradient id="w-rehaut" x1=".1" y1="0" x2=".75" y2="1">
					<stop offset="0" stopColor="#01060f" />
					<stop offset=".55" stopColor="#04122a" />
					<stop offset=".85" stopColor="#23426f" />
					<stop offset="1" stopColor="#0b1f3e" />
				</linearGradient>
				<linearGradient id="w-crystal" x1=".15" y1="0" x2=".85" y2="1">
					<stop offset="0" stopColor="#9fc0e6" />
					<stop offset=".25" stopColor="#28507f" />
					<stop offset=".6" stopColor="#04101f" />
					<stop offset="1" stopColor="#3c5f8b" />
				</linearGradient>
				<radialGradient id="w-depth">
					<stop offset=".7" stopColor="#010714" stopOpacity="0" />
					<stop offset="1" stopColor="#010714" stopOpacity=".72" />
				</radialGradient>
				<linearGradient id="w-applied" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0" stopColor="#fff" />
					<stop offset="1" stopColor="#aab2be" />
				</linearGradient>
				<clipPath id="w-dial"><circle r="119.5" /></clipPath>
			</defs>
			<circle r="145" fill="#020a18" />
			<circle r="142.3" fill="none" stroke="url(#w-crystal)" strokeWidth="1.5" />
			<circle r="138.8" fill="none" stroke="url(#w-crystal)" strokeOpacity=".7" strokeWidth=".9" />
			<circle r="137.5" fill="url(#w-rehaut)" />
			{Array.from({ length: 60 }, (_, m) =>
				m % 5 ? (
					<path key={m} d="M0 -128V-122" transform={`rotate(${m * 6})`} stroke="#c3d0e2" strokeWidth=".8" />
				) : (
					<rect key={m} x="-3" y="-131" width="6" height="9.5" transform={`rotate(${m * 6})`} fill={m > 12 && m < 38 ? "#e9f0f9" : "#94a2b8"} />
				)
			)}
			<g clipPath="url(#w-dial)">
				<image href={water} x="-120" y="-120" width="240" height="240" />
				<circle r="120" fill="url(#w-depth)" />
			</g>
			<circle r="119.5" fill="none" stroke="#000712" strokeWidth="1.2" />

			{/* Shadows the blocks cast on the water. */}
			<g transform="translate(2 3)" fill="#00040c" fillOpacity=".55">
				{HOURS.map((h) => (
					<rect key={h} x={h % 3 ? -7.4 : -9} y={h % 3 ? -115.5 : -119} width={h % 3 ? 14.8 : 18} height={h % 3 ? 30.5 : 36} transform={`rotate(${h * 30})`} />
				))}
				<path d="M-15 -116H15L21.5 -109L12.5 -82H-12.5L-21.5 -109z" />
			</g>
			{HOURS.map((h) => <Block key={h} hour={h} />)}
			{/* Twelve o’clock. */}
			<path d="M-15 -116H15L21.5 -109L12.5 -82H-12.5L-21.5 -109z" fill="#a9adb3" />
			<path d="M-15 -116H15L21.5 -109L17.5 -108L13 -113H-13L-17.5 -108L-21.5 -109z" fill="#f4f6f8" />
			<path d="M-12.5 -82H12.5L10.5 -85.5H-10.5z" fill="#5d6169" />
			<path d="M21.5 -109L12.5 -82L10.5 -85.5L17.5 -108z" fill="#777b83" />
			<path d="M-13 -113H-1.7V-85.5H-10.5L-17.5 -108zM13 -113H1.7V-85.5H10.5L17.5 -108z" fill="#f3f5f4" stroke="#8d9198" strokeWidth=".6" />
			<path d="M0 -116V-82" stroke="#6e727a" strokeWidth="1.3" />

			{/* Power reserve. */}
			<g fill="none" stroke="#c4cedb">
				<path d="M-66.5 60.5A37 37 0 0 1 -63.5 36" strokeWidth="4.2" stroke="#a8b6c8" />
				<path d="M-62 33A37 37 0 0 1 -31 17V22.5" strokeWidth="1.2" />
				<path d="M-68.5 60.7L-31 54" strokeWidth="1.9" />
				<circle cx="-31" cy="54" r="4.8" fill="#b9c5d4" stroke="none" />
			</g>

			<g textAnchor="middle" fontFamily='"Instrument Sans", system-ui, sans-serif'>
				<g fontFamily='Archivo, "Arial Black", sans-serif' fontSize="19" fontWeight="800" letterSpacing="1.2">
					<text x="1.6" y="-53" fill="#00060f" fillOpacity=".7">COLE</text>
					<text x=".6" y="-54" fill="url(#w-applied)">COLE</text>
				</g>
				<text y="-41" fontSize="10.5" fontWeight="500" fill="#dfe6ef">Toronto</text>
				<g className="fine-print" fontSize="7.8" fill="#c6d3e4">
					<text y="50">Full-Stack</text>
					<text y="60">Software</text>
					<text y="70">Developer</text>
				</g>
			</g>
		</svg>
	);
}

const HOUR_HAND = "M-6 -79.5H6L12.5 -22L13.5 -8L12 14L7 25H-7L-12 14L-13.5 -8L-12.5 -22z";
const MINUTE_HAND = "M0 -117L16.5 -81H5L8 -20L11 -6L10 20L5.5 27H-5.5L-10 20L-11 -6L-8 -20L-5 -81H-16.5z";

/** A working diver's watch showing Toronto time, with a gliding second hand and a bezel that turns. */
export default function Dial({ paused }) {
	const face = useRef(null);
	const [bezel, setBezel] = useState(0);

	// The prerendered page shows 10:10, as watch adverts do, until this runs.
	useEffect(() => {
		const root = face.current;
		const turn = (name, deg) => {
			for (const el of root.querySelectorAll(name)) el.setAttribute("transform", `rotate(${deg.toFixed(2)})`);
		};
		const set = () => {
			const t = torontoTime();
			const m = t.minute + t.second / 60;
			turn(".hour-hand", ((t.hour % 12) + m / 60) * 30);
			turn(".minute-hand", m * 6);
			root.setAttribute("aria-label", `A diver’s watch showing ${spoken.format(new Date())} in Toronto`);
			return t.second * 1000 + (Date.now() % 1000);
		};
		// The second hand can fall out of step when the tab is hidden or the
		// computer sleeps, so line it up again whenever it is noticeably off.
		const sync = () => {
			if (document.hidden) return;
			const now = set();
			if (paused) return;
			for (const hand of root.querySelectorAll(".second-hand")) {
				for (const a of hand.getAnimations?.() ?? []) {
					const off = Math.abs((a.currentTime % 60000) - now);
					if (Math.min(off, 60000 - off) > 200) a.currentTime = now;
				}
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

	// Light sliding over the ceramic. Turning a layer is cheap; redrawing it is not.
	const shine = useRef(null);
	const glint = useRef(null);
	useScrollFrame(
		useCallback(({ x }) => {
			if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
			const turn = `rotate(${(x * 36 + window.scrollY / 14).toFixed(1)}deg)`;
			shine.current.style.transform = turn;
			glint.current.style.transform = turn;
		}, [])
	);

	// Divers put the triangle on the minute hand, then read minutes gone off the
	// bezel. Like the real one it only turns anticlockwise, in whole minutes.
	const set = bezel % 360 !== 0;
	const onTurn = () => {
		if (set) return setBezel(Math.floor(bezel / 360) * 360);
		const { minute } = torontoTime();
		setBezel(bezel - 360 + (minute || 60) * 6 - (minute ? 0 : 360));
	};

	return (
		<div className="dial">
			<Body />
			<button
				type="button"
				className="dial-bezel"
				aria-pressed={set}
				aria-label="Turn the bezel to the minute hand"
				title="Turn the bezel to the minute hand"
				onClick={onTurn}
			>
				<span style={{ transform: `rotate(${bezel}deg)` }}><BezelPrint /></span>
			</button>
			<i className="dial-edge" />
			<i className="dial-shine"><i ref={shine} /></i>
			<div className="dial-face" ref={face} role="img" aria-label="A diver’s watch">
				<Face />
				<svg className="hands" viewBox="-145 -145 290 290" aria-hidden="true">
					<defs>
						<linearGradient id="w-hand" x1="0" x2="1">
							<stop offset="0" stopColor="#e4e6e8" />
							<stop offset=".5" stopColor="#c3c7cc" />
							<stop offset="1" stopColor="#989ea7" />
						</linearGradient>
					</defs>
					<g transform="translate(2 3.5)" fill="#000610" fillOpacity=".5">
						<path className="hour-hand" transform="rotate(305)" d={HOUR_HAND} />
					</g>
					<g className="hour-hand" transform="rotate(305)">
						<path d={HOUR_HAND} fill="url(#w-hand)" stroke="#6d747f" strokeWidth=".6" />
						<path d="M-3.7 -74H3.7L7 -24H-7z" fill="#f5f7f6" stroke="#777e88" strokeWidth=".9" />
					</g>
					<g transform="translate(2.5 4.5)" fill="#000610" fillOpacity=".45">
						<path className="minute-hand" transform="rotate(60)" d={MINUTE_HAND} />
					</g>
					<g className="minute-hand" transform="rotate(60)">
						<path d={MINUTE_HAND} fill="url(#w-hand)" stroke="#6d747f" strokeWidth=".6" />
						<path d="M0 -109.5L11.5 -84H-11.5zM-2.6 -77H2.6L4.7 -25H-4.7z" fill="#f5f7f6" stroke="#777e88" strokeWidth=".9" />
					</g>
					<circle r="8.5" fill="#8b929d" />
				</svg>
				<div className="second-shadow"><SecondHand shadow /></div>
				<SecondHand />
				<i className="dial-glint"><i ref={glint} /></i>
			</div>
		</div>
	);
}

// Its own layer, so gliding costs no redrawing.
function SecondHand({ shadow }) {
	const [steel, lume] = shadow ? ["#000610", "#000610"] : ["#c9d0d9", "#f8faf9"];
	return (
		<svg className="second-hand" viewBox="-145 -145 290 290" aria-hidden="true">
			<path d="M-.5 -125H.5L1.3 0H-1.3z" fill={steel} />
			<path d="M-1.6 0H1.6V36H-1.6z" fill={steel} />
			<circle cy="43" r="8" fill={lume} stroke={shadow ? steel : "#5f6b7c"} strokeWidth="2.2" />
			{!shadow && (
				<>
					<circle r="8" fill="#aeb5bf" stroke="#4d5867" strokeWidth="1.6" />
					<circle r="3" fill="#d9dee4" stroke="#69727f" strokeWidth=".7" />
				</>
			)}
		</svg>
	);
}
