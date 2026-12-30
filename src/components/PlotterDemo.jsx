import React, { useCallback, useRef } from "react";
import base from "../assets/projects/plotter-front-base.webp";
import beamImage from "../assets/projects/plotter-front-beam.webp";
import penImage from "../assets/projects/plotter-front-pen.webp";
import MotionToggle from "./MotionToggle.jsx";
import { useAnimation } from "../hooks/useAnimation.js";
import { arc, DOCK, follow, plan } from "../utils/plotter.js";

// In millimetres, y up. Only the SVG at the end turns y upside down.
const PEN = [609.5, 457]; // Where the pen is in the pictures.

const line = (...points) => points;
// The Toronto skyline, one stroke after another.
const STROKES = [
	line(
		[110, 210], [170, 210], [170, 350], [240, 350], [240, 290], [300, 290], [300, 450], [330, 480], [360, 450], [360, 330],
		[430, 330], [430, 400], [500, 400], [500, 210], [556, 210], [580, 520], [556, 545], [556, 575], [582, 592], [592, 690],
		[596, 780], [600, 690], [610, 592], [636, 575], [636, 545], [612, 520], [636, 210], [690, 210], [690, 380], [760, 380],
		[760, 500], [830, 500], [830, 310], [890, 310], [890, 430], [950, 430], [950, 270], [1020, 270], [1020, 210], [1100, 210]
	),
	line([1090, 160], [130, 160]),
	line([200, 120], [1010, 120]),
	arc(930, 690, 62, 0, 360),
];

const PLAN = plan(STROKES);

const flip = (y) => 1042 - y;
const toPath = (points) => points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${flip(y).toFixed(1)}`).join("");

/** The plotter seen from the front, drawing a picture over and over. */
export default function PlotterDemo() {
	const root = useRef(null);
	const beam = useRef(null);
	const pen = useRef(null);
	const ink = useRef(null);

	const [paused, setPaused] = useAnimation(
		root,
		useCallback((seconds) => {
			const { at, drawn, ink: strength } = follow(PLAN, seconds);
			beam.current.setAttribute("transform", `translate(${at[0] - PEN[0]} 0)`);
			pen.current.setAttribute("transform", `translate(0 ${PEN[1] - at[1]})`);
			ink.current.setAttribute("d", drawn.map(toPath).join(""));
			ink.current.setAttribute("opacity", strength);
		}, [])
	);

	return (
		<div ref={root} className="moving">
			<MotionToggle paused={paused} onChange={setPaused} label="the plotter" />
			<svg
				className="plotter-demo"
				viewBox="-251 -20 1690 1210"
				role="img"
				aria-label="The plotter’s beam and pen moving across the whiteboard, drawing the Toronto skyline"
			>
				<image href={base} x="-231" y="0" width="1650" height="1170" />
				{/* The finished drawing shows until the animation starts. */}
				<path ref={ink} d={STROKES.map(toPath).join("")} />
				<g ref={beam} transform={`translate(${DOCK[0] - PEN[0]} 0)`}>
					<image href={beamImage} x="511.5" y={flip(1017.5)} width="89" height="1120" />
					<g ref={pen}>
						<image href={penImage} x="531.7" y={flip(498.3)} width="139.3" height="118.7" />
					</g>
				</g>
			</svg>
		</div>
	);
}
