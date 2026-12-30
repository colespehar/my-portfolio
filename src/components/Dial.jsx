import React, { useCallback, useEffect, useRef, useState } from "react";
import { useScrollFrame } from "../hooks/useScrollFrame.js";
import brushed from "../assets/watch/brushed.webp";

// Every drawing here has the centre of the dial at 0,0. The bezel
// is 386 units across, the whole watch 424 by 682.
const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const TEETH = 72;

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

const polar = (r, deg) => {
	const a = (deg * Math.PI) / 180;
	return `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`;
};

function toothed(tip, root) {
	const step = 360 / TEETH;
	let d = "";
	for (let i = 0; i < TEETH; i++) {
		const at = i * step;
		d += `${i ? "L" : "M"}${polar(tip, at - 1.2)}A${tip} ${tip} 0 0 1 ${polar(tip, at + 1.2)}L${polar(root, at + 1.8)}A${root} ${root} 0 0 1 ${polar(root, at + step - 1.8)}`;
	}
	return `${d}z`;
}
const TOOTHED = toothed(192, 188.4);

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

// The sides of the case as curves, from the top lug to the bottom one.
const LEFT = "M-95 -209.5Q-112 -209 -121 -198C-150 -160 -190 -92 -190 6C-190 104 -152 176 -123 218Q-114 229 -98 230.5";
const RIGHT = "M95 -209.5Q112 -209 121 -198C143 -168 166 -128 181 -78Q186 -58 200 -50Q208 -45 208 -34H198V38H208Q208 50 200 55Q187 62 182 82C168 138 144 186 123 218Q114 229 98 230.5";
const METAL = `${LEFT}L-82.5 352Q-81 362 -76 363.5H76Q81 362 82.5 352L98 230.5Q114 229 123 218C144 186 168 138 182 82Q187 62 200 55Q208 50 208 38V-34Q208 -45 200 -50Q186 -58 181 -78C166 -128 143 -168 121 -198Q112 -209 95 -209.5L82 -298Q80 -309 74 -314.5H-74Q-80 -309 -82 -298z`;

function Case() {
	return (
		<>
			{/* Crown, with its flutes catching the light in bands. */}
			<path d="M190 -28H202V32H190z" fill="#0c1a30" />
			<path d="M201 -26H217Q223 -25 223.5 -19V23Q223 29 217 30H201z" fill="url(#w-crown)" />
			{[-21, -15, -9, -3, 3, 9, 15, 21, 26].map((y) => (
				<path key={y} d={`M203 ${y}H223`} stroke="#13233c" strokeOpacity=".6" strokeWidth="1.3" />
			))}
			<path d="M202.5 -26V30" stroke="#fff" strokeOpacity=".5" strokeWidth="1" />

			{/* The bezel hides the middle of the case. */}
			<path d={`${LEFT}L-97 130L-150 0L-97 -130z`} fill="url(#w-left)" />
			<path d={`${RIGHT}L97 130L150 0L97 -130z`} fill="url(#w-right)" />
			{/* A polished bevel follows each curve. */}
			<path d="M-121 -198C-150 -160 -190 -92 -190 6C-189 -84 -147 -150 -114 -196z" fill="#fff" fillOpacity=".9" />
			<path d="M-190 6C-190 104 -152 176 -123 218L-116 214C-146 170 -186 100 -190 6z" fill="#d5dbe4" fillOpacity=".7" />
			<path d="M121 -198C143 -168 166 -128 181 -78L175 -76C160 -124 137 -164 114 -195z" fill="#fbfcff" />
			<path d="M182 82C168 138 144 186 123 218L116 214C138 180 161 134 175 80z" fill="url(#w-bevel)" />
			<path d="M181 -78Q186 -58 200 -50Q208 -45 208 -34" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.4" />
			<path d="M208 38Q208 50 200 55Q187 62 182 82" fill="none" stroke="#1b2a40" strokeOpacity=".6" strokeWidth="1.4" />
			{/* Where the bracelet meets the case. */}
			<path d="M-96 -207L-97.5 -140M-98.5 228L-98 140M96.5 -207L97.5 -140M98.5 228L98 140" stroke="#0e1b30" strokeWidth="1.8" />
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

const NUMERALS = [10, 20, 30, 40, 50];

// Single minutes are marked for the first fifteen only, where the printing leaves room.
const MINUTES = [2, 3, 4, 6, 7, 8, 12, 13, 14];

/** The steel edge and the printing: everything that turns. */
function BezelPrint() {
	return (
		<svg viewBox="-193 -193 386 386" aria-hidden="true">
			<path d={`${TOOTHED}M0 -181.5A181.5 181.5 0 1 0 0 181.5A181.5 181.5 0 1 0 0 -181.5z`} fillRule="evenodd" fill="#c9ccd1" stroke="#38465c" strokeOpacity=".8" strokeWidth=".9" />
			<g fill="#f4f7fb">
				{MINUTES.map((m) => (
					<rect key={m} x="-1.2" y="-172" width="2.4" height="14" transform={`rotate(${m * 6})`} />
				))}
				{[5, 15, 25, 35, 45, 55].map((m) => (
					<rect key={m} x="-3" y="-173" width="6" height="21" rx="1" transform={`rotate(${m * 6})`} />
				))}
				<path d="M-17 -174H17L0 -147z" stroke="#f4f7fb" strokeWidth="2" strokeLinejoin="round" />
				<circle cy="-165" r="5.4" fill="#cfe6f5" stroke="#123a69" strokeWidth="1.4" />
				<g fontFamily='Archivo, "Arial Black", sans-serif' fontSize="25" fontWeight="800" textAnchor="middle">
					{NUMERALS.map((m) => <text key={m} y="-153.5" transform={`rotate(${m * 6})`}>{m}</text>)}
				</g>
			</g>
		</svg>
	);
}

/* ---------- Dial ---------- */

const PLOTS = [1, 2, 4, 5, 7, 8, 10, 11];
const TRIANGLE = "M-15.5 -117H15.5L0 -84z";

function Bar({ hour }) {
	return (
		<g transform={`rotate(${hour * 30})`}>
			<Bevel w={6.6} out={117} inn={84} turn={hour * 30} />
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

/** The ring around the dial and its minute marks. */
function Ring() {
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
		</svg>
	);
}

function Face() {
	return (
		<svg viewBox="-145 -145 290 290" aria-hidden="true">
			<defs>
				<linearGradient id="w-applied" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0" stopColor="#fff" />
					<stop offset="1" stopColor="#8f98a5" />
				</linearGradient>
			</defs>
			{/* Shadows the markers cast on the dial. */}
			<g transform="translate(1.6 2.6)" fill="#00040c" fillOpacity=".5">
				{PLOTS.map((h) => <circle key={h} cy="-101" r="10.4" transform={`rotate(${h * 30})`} />)}
				{[6, 9].map((h) => <rect key={h} x="-6.6" y="-117" width="13.2" height="33" transform={`rotate(${h * 30})`} />)}
				<path d={TRIANGLE} />
				<rect x="83" y="-11.5" width="33" height="23" rx="2" />
			</g>
			{PLOTS.map((h) => (
				<g key={h} transform={`rotate(${h * 30}) translate(0 -101) rotate(${h * -30})`}>
					<circle r="10.4" fill="url(#w-applied)" />
					<circle r="8" fill="#f1f5f3" stroke="#7d848e" strokeWidth=".6" />
				</g>
			))}
			{[6, 9].map((h) => <Bar key={h} hour={h} />)}
			<path d={TRIANGLE} fill="url(#w-applied)" stroke="url(#w-applied)" strokeWidth="2" strokeLinejoin="round" />
			<path d="M-11.2 -114.4H11.2L0 -90.5z" fill="#f1f5f3" stroke="#7d848e" strokeWidth=".6" />
			{/* The date takes the place of the marker at 3. */}
			<rect x="83" y="-11.5" width="33" height="23" rx="2" fill="#f1f3f2" stroke="url(#w-applied)" strokeWidth="2.2" />
			<text className="date" x="99.5" y="6.2" textAnchor="middle" fontFamily='"Instrument Sans", system-ui, sans-serif' fontSize="17" fontWeight="600" fill="#0b1930" />

			<g textAnchor="middle" fontFamily='"Instrument Sans", system-ui, sans-serif'>
				<g fontFamily='Archivo, "Arial Black", sans-serif' fontSize="19" fontWeight="800" letterSpacing="1.2">
					<text x="1.6" y="-53" fill="#00060f" fillOpacity=".7">COLE</text>
					<text x=".6" y="-54" fill="url(#w-applied)">COLE</text>
				</g>
				<text y="-41" fontSize="10.5" fontWeight="500" fill="#dfe6ef">Toronto</text>
				<g className="fine-print" fontSize="7.8" fill="#c6d3e4">
					<text y="48">Full-Stack</text>
					<text y="59">Software Developer</text>
				</g>
			</g>
		</svg>
	);
}

const HOUR_HAND = "M0 -80L9 -66L6 -8V20H-6V-8L-9 -66z";
const MINUTE_HAND = "M0 -117L6.5 -104L4.8 -8V24H-4.8V-8L-6.5 -104z";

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
			root.querySelector(".date").textContent = t.day;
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
				<Ring />
				<i className="dial-sunburst" />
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
						<path d="M0 -75.5L6.4 -65L4.2 -20H-4.2L-6.4 -65z" fill="#f5f7f6" stroke="#777e88" strokeWidth=".9" />
					</g>
					<g transform="translate(2.5 4.5)" fill="#000610" fillOpacity=".45">
						<path className="minute-hand" transform="rotate(60)" d={MINUTE_HAND} />
					</g>
					<g className="minute-hand" transform="rotate(60)">
						<path d={MINUTE_HAND} fill="url(#w-hand)" stroke="#6d747f" strokeWidth=".6" />
						<path d="M0 -112L4.2 -103L3 -20H-3L-4.2 -103z" fill="#f5f7f6" stroke="#777e88" strokeWidth=".9" />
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
			<path d="M-1.3 0H1.3L2.6 34H-2.6z" fill={steel} />
			<path d="M0 -92L3.8 -84L0 -76L-3.8 -84z" fill={lume} stroke={steel} strokeWidth="1.2" />
			{!shadow && (
				<>
					<circle r="8" fill="#aeb5bf" stroke="#4d5867" strokeWidth="1.6" />
					<circle r="3" fill="#d9dee4" stroke="#69727f" strokeWidth=".7" />
				</>
			)}
		</svg>
	);
}
