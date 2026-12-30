import React, { useCallback, useEffect, useRef, useState } from "react";
import { useScrollFrame } from "../hooks/useScrollFrame.js";
import brushed from "../assets/watch/brushed.webp";

// Every drawing here has the centre of the dial at 0,0. The bezel
// is 386 units across, the whole watch 424 by 682.
const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const TEETH = 90;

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
		d += `${i ? "L" : "M"}${polar(tip, at - 1)}A${tip} ${tip} 0 0 1 ${polar(tip, at + 1)}L${polar(root, at + 1.5)}A${root} ${root} 0 0 1 ${polar(root, at + step - 1.5)}`;
	}
	return `${d}z`;
}
const TOOTHED = toothed(192, 189.4);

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

// Drawn straight on, at 9.5 units to the millimetre: a 41 mm case, 48 mm from
// lug to lug, on a 21 mm bracelet that narrows as it leaves the case.
const LUG = 222;
const LINK = 64;
const half = (y) => 100 - (Math.abs(y) - LUG) * 0.055;

/** One link, from y to y + LINK. The middle ones sit half a step off the sides. */
function Link({ y, side }) {
	const [top, end] = [y + 0.9, y + LINK - 0.9];
	const edges = side ? [side * 44.6, side * half(top), side * half(end), side * 44.6] : [-43, 43, 43, -43];
	const [a, b, c, d] = edges;
	const shape = `M${a} ${top}H${b}L${c} ${end}H${d}z`;
	return (
		<>
			<path d={shape} fill={side ? "url(#w-link)" : "url(#w-mid)"} />
			<path d={`M${a} ${top + 0.6}H${b}`} stroke="#fff" strokeOpacity=".75" strokeWidth="1.2" />
			<path d={`M${d} ${end - 0.5}H${c}`} stroke="#1a2432" strokeOpacity=".5" strokeWidth="1" />
			{side ? (
				<path d={`M${b - side} ${top}L${c - side} ${end}`} stroke={side < 0 ? "#fff" : "#39465a"} strokeOpacity=".6" strokeWidth="1.6" />
			) : (
				<path d={`M-42.2 ${top}V${end}`} stroke="#fff" strokeOpacity=".5" strokeWidth="1" />
			)}
		</>
	);
}

const SIDES = [-LUG - 2 * LINK, -LUG - LINK, LUG, LUG + LINK, LUG + 2 * LINK];
const MIDDLES = [-LUG - 14 - 2 * LINK, -LUG - 14 - LINK, LUG + 14, LUG + 14 + LINK, LUG + 14 + 2 * LINK];

function Bracelet() {
	return (
		<>
			{/* The dark between the links. */}
			<path d={`M${-half(350)} -350H${half(350)}L100 -${LUG}V${LUG}L${half(414)} 414H${-half(414)}L-100 ${LUG}V-${LUG}z`} fill="#101722" />
			{SIDES.map((y) => [-1, 1].map((side) => <Link key={`${y}${side}`} y={y} side={side} />))}
			{MIDDLES.map((y) => <Link key={y} y={y} />)}
			{/* The solid end pieces that fill the space between the lugs. */}
			{[-1, 1].map((v) => (
				<g key={v}>
					<path d={`M-100 ${v * 140}V${v * (LUG - 1)}H-44.6V${v * (LUG + 13)}H44.6V${v * (LUG - 1)}H100V${v * 140}z`} fill={v < 0 ? "url(#w-endA)" : "url(#w-endB)"} />
					<path d={`M-44 ${v * 150}V${v * (LUG + 13)}M44 ${v * 150}V${v * (LUG + 13)}`} stroke="#1a2432" strokeOpacity=".7" strokeWidth="1.5" />
					<path d={`M-42.7 ${v * 150}V${v * (LUG + 13)}M45.3 ${v * 150}V${v * (LUG - 1)}`} stroke="#fff" strokeOpacity=".45" strokeWidth=".9" />
				</g>
			))}
		</>
	);
}

// Down one side of the case, from the inside of the top lug to the bottom one.
const LEFT = `M-101 -${LUG + 4}H-131Q-138 -${LUG + 4} -142 -217C-164 -180 -190 -126 -195 -60Q-197 0 -195 60C-190 126 -164 180 -142 217Q-138 ${LUG + 4} -131 ${LUG + 4}H-101`;
// The right side swells into the two guards either side of the crown.
const RIGHT = `M101 -${LUG + 4}H131Q138 -${LUG + 4} 142 -217C164 -180 188 -132 194 -76C197 -58 213 -56 213 -42V-35H198V35H213V42C213 56 197 58 194 76C188 132 164 180 142 217Q138 ${LUG + 4} 131 ${LUG + 4}H101`;

function Case() {
	return (
		<>
			{/* Crown, with its flutes catching the light in bands. */}
			<path d="M196 -30H206V30H196z" fill="#121a26" />
			<path d="M205 -33H224Q230 -32 230 -26V26Q230 32 224 33H205z" fill="url(#w-crown)" />
			{Array.from({ length: 13 }, (_, i) => 32 * Math.sin(((i - 6) / 6.6) * (Math.PI / 2))).map((y) => (
				<path key={y} d={`M207 ${y.toFixed(1)}H229.6`} stroke="#141c28" strokeOpacity=".6" strokeWidth="1.5" />
			))}
			<path d="M206 -33V33" stroke="#fff" strokeOpacity=".5" strokeWidth="1.2" />

			{/* The bezel hides the middle of the case. */}
			<path d={`${LEFT}z`} fill="url(#w-left)" />
			<path d={`${RIGHT}z`} fill="url(#w-right)" />
			{/* The polished flank, seen as a bright line round the brushed top. */}
			<path d={LEFT} fill="none" stroke="url(#w-flank)" strokeWidth="3.4" />
			<path d={RIGHT} fill="none" stroke="url(#w-flank)" strokeWidth="3.4" />
			<path d="M-100.5 -226V-130M100.5 -226V-130M-100.5 226V130M100.5 226V130" stroke="#121a26" strokeWidth="1.8" />
		</>
	);
}

function Body() {
	return (
		<svg viewBox="-198 -316 424 682" aria-hidden="true">
			<defs>
				{/* Brushed steel: each link is slightly domed, so it darkens towards both ends. */}
				<Gradient id="w-link" stops={[[0, "#9ba1a9"], [0.18, "#c3c7cc"], [0.5, "#d9dbde"], [0.82, "#b4b9c0"], [1, "#868d97"]]} />
				<Gradient id="w-mid" stops={[[0, "#a9aeb5"], [0.18, "#d3d6d9"], [0.5, "#eceded"], [0.82, "#c2c6cb"], [1, "#90969f"]]} />
				<Gradient id="w-endA" stops={[[0, "#c9ccd0"], [0.5, "#dcdee0"], [1, "#aab0b7"]]} />
				<Gradient id="w-endB" stops={[[0, "#7d848f"], [0.6, "#b3b8bf"], [1, "#c6c9cd"]]} />
				<Gradient id="w-left" stops={[[0, "#e4e5e6"], [0.2, "#d3d6d9"], [0.5, "#b3b9c1"], [0.8, "#a4abb5"], [1, "#c0c4ca"]]} />
				<Gradient id="w-right" stops={[[0, "#dcdee0"], [0.2, "#c3c7cc"], [0.5, "#959da9"], [0.8, "#8a929e"], [1, "#aeb3bb"]]} />
				<linearGradient id="w-flank" gradientUnits="userSpaceOnUse" x1="-200" y1="-220" x2="200" y2="220">
					<stop offset="0" stopColor="#fff" />
					<stop offset=".45" stopColor="#dfe3e8" />
					<stop offset=".6" stopColor="#5c6675" />
					<stop offset="1" stopColor="#a7aeb8" />
				</linearGradient>
				<Gradient id="w-crown" stops={[[0, "#5b6472"], [0.16, "#eef0f2"], [0.32, "#b4bac2"], [0.5, "#e2e5e8"], [0.68, "#8b939f"], [0.86, "#4a5362"], [1, "#1b2330"]]} />
				{/* The bracelet bends away from the light below the case. */}
				<linearGradient id="w-away" gradientUnits="userSpaceOnUse" x1="0" y1="-350" x2="0" y2="400">
					<stop offset="0" stopColor="#0b121c" stopOpacity=".45" />
					<stop offset=".16" stopColor="#0b121c" stopOpacity="0" />
					<stop offset=".8" stopColor="#0b121c" stopOpacity=".08" />
					<stop offset="1" stopColor="#0b121c" stopOpacity=".75" />
				</linearGradient>
				<linearGradient id="w-steel" gradientUnits="userSpaceOnUse" x1="-120" y1="-150" x2="120" y2="150">
					<stop offset="0" stopColor="#f3f2f0" />
					<stop offset=".45" stopColor="#c4c8ce" />
					<stop offset=".75" stopColor="#7d8796" />
					<stop offset="1" stopColor="#5b667a" />
				</linearGradient>
				<linearGradient id="w-ceramic" gradientUnits="userSpaceOnUse" x1="-120" y1="-140" x2="90" y2="150">
					<stop offset="0" />
					<stop offset=".3" />
					<stop offset=".62" />
					<stop offset="1" />
				</linearGradient>
				<pattern id="w-brushed" patternUnits="userSpaceOnUse" width="160" height="160">
					<image href={brushed} width="160" height="160" preserveAspectRatio="none" />
				</pattern>
				<radialGradient id="w-under" gradientUnits="userSpaceOnUse" cx="2" cy="5" r="203">
					<stop offset=".9" stopColor="#050f20" stopOpacity=".6" />
					<stop offset="1" stopColor="#050f20" stopOpacity="0" />
				</radialGradient>
				<clipPath id="w-metal">
					<path d={`${LEFT}z`} />
					<path d={`${RIGHT}z`} />
					<path d="M-94 -350H94L100 -222V222L91 414H-91L-100 222V-222z" />
				</clipPath>
			</defs>
			<Bracelet />
			<Case />
			<g clipPath="url(#w-metal)">
				<path d="M-215 -350H215V414H-215z" fill="url(#w-brushed)" opacity=".16" />
				<path d="M-215 -350H215V414H-215z" fill="url(#w-away)" />
				{/* The bezel’s shadow on the case. */}
				<circle cx="2" cy="5" r="203" fill="url(#w-under)" />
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
			<g className="bezel-ink">
				{MINUTES.map((m) => (
					<rect key={m} x="-1" y="-174" width="2" height="13" transform={`rotate(${m * 6})`} />
				))}
				{[5, 15, 25, 35, 45, 55].map((m) => (
					<rect key={m} x="-2.6" y="-174" width="5.2" height="24" rx=".6" transform={`rotate(${m * 6})`} />
				))}
				<path d="M-17 -174H17L0 -147z" strokeWidth="2" strokeLinejoin="round" />
				<circle cy="-165" r="5.4" className="pip" strokeWidth="1.4" />
				<g fontFamily='"Instrument Sans", system-ui, sans-serif' fontSize="33" fontWeight="600" textAnchor="middle">
					{NUMERALS.map((m) => <text key={m} y="-150.5" transform={`rotate(${m * 6})`}>{m}</text>)}
				</g>
			</g>
		</svg>
	);
}

/* ---------- Dial ---------- */

const PLOTS = [1, 2, 4, 5, 7, 8, 10, 11];
const TRIANGLE = "M-18.5 -118H18.5L0 -82z";

function Bar({ hour }) {
	return (
		<g transform={`rotate(${hour * 30})`}>
			<Bevel w={7.6} out={119} inn={78} turn={hour * 30} />
		</g>
	);
}

// A raised block: four sloping sides around a flat of lume. The sides are lit by
// where they end up facing, not by where they are on the block.
function Bevel({ w, out, inn, turn }) {
	const b = 2.2;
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

/** The crystal and the thin sloping ring around the dial. */
function Ring() {
	return (
		<svg viewBox="-145 -145 290 290" aria-hidden="true">
			<defs>
				<linearGradient id="w-rehaut" x1=".1" y1="0" x2=".75" y2="1">
					<stop offset="0" />
					<stop offset=".55" />
					<stop offset=".85" />
					<stop offset="1" />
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
						<circle r="141.5" fill="url(#w-rehaut)" />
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
			<g className="minute-track">
				{Array.from({ length: 60 }, (_, m) => (
					<path key={m} d={m % 5 ? "M0 -133V-126.5" : "M0 -133V-124"} strokeWidth={m % 5 ? 0.9 : 2.6} transform={`rotate(${m * 6})`} />
				))}
			</g>
			{/* Shadows the markers cast on the dial. */}
			<g transform="translate(1.6 2.6)" fill="#00040c" fillOpacity=".5">
				{PLOTS.map((h) => <circle key={h} cy="-106" r="12.6" transform={`rotate(${h * 30})`} />)}
				{[6, 9].map((h) => <rect key={h} x="-7.6" y="-119" width="15.2" height="41" transform={`rotate(${h * 30})`} />)}
				<path d={TRIANGLE} />
				<rect x="86" y="-12.5" width="34" height="25" rx="2" />
			</g>
			{PLOTS.map((h) => (
				<g key={h} transform={`rotate(${h * 30}) translate(0 -106) rotate(${h * -30})`}>
					<circle r="12.6" fill="url(#w-applied)" />
					<circle r="10.4" fill="#f1f5f3" stroke="#7d848e" strokeWidth=".6" />
				</g>
			))}
			{[6, 9].map((h) => <Bar key={h} hour={h} />)}
			<path d={TRIANGLE} fill="url(#w-applied)" stroke="url(#w-applied)" strokeWidth="2" strokeLinejoin="round" />
			<path d="M-14.6 -115.6H14.6L0 -87.4z" fill="#f1f5f3" stroke="#7d848e" strokeWidth=".6" />
			{/* The date takes the place of the marker at 3. */}
			<rect x="86" y="-12.5" width="34" height="25" rx="2" fill="#f1f3f2" stroke="url(#w-applied)" strokeWidth="2.2" />
			<text className="date" x="103" y="6.6" textAnchor="middle" fontFamily='"Instrument Sans", system-ui, sans-serif' fontSize="19" fontWeight="600" fill="#0b1930" />

			<g textAnchor="middle" fontFamily='"Instrument Sans", system-ui, sans-serif'>
				<g fontFamily='Archivo, "Arial Black", sans-serif' fontSize="18" fontWeight="800" letterSpacing="1.4">
					<text className="name-shadow" x="1.6" y="-53">COLE</text>
					<text className="name" x=".6" y="-54" fill="url(#w-applied)">COLE</text>
				</g>
				<text className="place" y="-41" fontSize="10" fontWeight="500">Toronto</text>
				<g className="fine-print" fontSize="7.8">
					<text y="46">Full-Stack</text>
					<text y="57">Software Developer</text>
				</g>
			</g>
		</svg>
	);
}

const HOUR_HAND = "M0 -84L10.5 -69L6.5 -6V20H-6.5V-6L-10.5 -69z";
const MINUTE_HAND = "M0 -127L7.6 -112L5 -6V24H-5V-6L-7.6 -112z";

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
						<path d="M0 -79.5L7.8 -68L4.6 -18H-4.6L-7.8 -68z" fill="#f5f7f6" stroke="#777e88" strokeWidth=".9" />
					</g>
					<g transform="translate(2.5 4.5)" fill="#000610" fillOpacity=".45">
						<path className="minute-hand" transform="rotate(60)" d={MINUTE_HAND} />
					</g>
					<g className="minute-hand" transform="rotate(60)">
						<path d={MINUTE_HAND} fill="url(#w-hand)" stroke="#6d747f" strokeWidth=".6" />
						<path d="M0 -121.5L5.1 -111L3 -18H-3L-5.1 -111z" fill="#f5f7f6" stroke="#777e88" strokeWidth=".9" />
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
			<path d="M-.6 -132H.6L1.3 0H-1.3z" fill={steel} />
			<path d="M-1.3 0H1.3L2.6 34H-2.6z" fill={steel} />
			<circle cy="-92" r="6" fill={lume} stroke={steel} strokeWidth="1.6" />
			{!shadow && (
				<>
					<circle r="8" fill="#aeb5bf" stroke="#4d5867" strokeWidth="1.6" />
					<circle r="3" fill="#d9dee4" stroke="#69727f" strokeWidth=".7" />
				</>
			)}
		</svg>
	);
}
