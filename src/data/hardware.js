import { arcadeBreakdown, plotterBreakdown } from "./projectBreakdowns.js";
import arcadeHover from "../assets/clips/arcade-frame.mp4";
import plotterHover from "../assets/clips/whiteboard-plotter.mp4";
import arcadeHero from "../assets/projects/arcade-hero.webp";
import arcadeHeroMd from "../assets/projects/arcade-hero-960.webp";
import arcadeHeroSm from "../assets/projects/arcade-hero-480.webp";
import arcadeLayers from "../assets/projects/arcade-layers.webp";
import arcadeLayersSm from "../assets/projects/arcade-layers-720.webp";
import arcadeBack from "../assets/projects/arcade-back.webp";
import arcadeDesk from "../assets/projects/arcade-desk.webp";
import arcadeDeskSm from "../assets/projects/arcade-desk-720.webp";
import arcadeBackSm from "../assets/projects/arcade-back-720.webp";
import plotterHero from "../assets/projects/plotter-hero.webp";
import plotterHeroMd from "../assets/projects/plotter-hero-960.webp";
import plotterHeroSm from "../assets/projects/plotter-hero-480.webp";
import plotterFront from "../assets/projects/plotter-front.webp";
import plotterFrontMd from "../assets/projects/plotter-front-960.webp";
import plotterCalendar from "../assets/projects/plotter-calendar.webp";
import plotterCalendarMd from "../assets/projects/plotter-calendar-960.webp";
import plotterPen from "../assets/projects/plotter-pen.webp";
import plotterPenSm from "../assets/projects/plotter-pen-720.webp";
import plotterClip from "../assets/projects/plotter-clip.webp";
import plotterClipSm from "../assets/projects/plotter-clip-720.webp";

const row = (sm, md, alt) => ({
	src: md,
	srcSet: `${sm} 480w, ${md} 960w`,
	sizes: "(max-width: 640px) 92vw, 237px",
	width: 960,
	height: 600,
	alt,
});
// `callouts` go in the order the scene in src/machines returns their spots.
const hero = (md, lg, alt, callouts, height = 1200) => ({
	src: lg,
	srcSet: `${md} 960w, ${lg} 1920w`,
	sizes: "(max-width: 1240px) 94vw, 1184px",
	width: 1920,
	height,
	alt,
	callouts,
});
const detail = (sm, lg, alt) => ({
	src: lg,
	srcSet: `${sm} 720w, ${lg} 1440w`,
	sizes: "(max-width: 900px) 94vw, 660px",
	width: 1440,
	height: 960,
	alt,
});

const STILLS = import.meta.glob("../assets/projects/screen-*.png", { eager: true, import: "default" });
const screen = (id, name) => ({ id, name, still: STILLS[`../assets/projects/screen-${id}.png`] });

// Neither machine is built yet. The main pictures are drawings of the designs
// (src/machines) and the details are renders of the CAD models. The
// text says "designed to" or "will" for anything that has not been tested.
export const ARCADE = {
	id: "arcade-frame",
	kind: "Hardware",
	status: "design",
	title: "Living Arcade Frame",
	stack: "C++, ESP32, LED matrix, electronics, CAD",
	text: arcadeBreakdown.lead,
	image: { ...row(arcadeHeroSm, arcadeHeroMd, "Drawing of the wall and desk arcade frames"), clip: arcadeHover },
	page: {
		description: "An LED arcade in a picture frame, designed in a wall size and a desk size, with 22 games, animations and clocks. By Cole Spehar.",
		imageAlt: "A large oak frame showing a pixel Toronto skyline, beside a small one showing a Canadiens score",
		motion: "arcade",
		hero: hero(
			arcadeHeroMd,
			arcadeHero,
			"Drawing of a large oak frame showing a pixel Toronto skyline, beside a small frame showing a Montréal Canadiens score",
			[
				{ x: 30.5, y: 54.2, label: "Wall Screen", text: "Four LED panels stacked into one screen, 64 × 128 lights." },
				{ x: 50.9, y: 72.8, label: "Knob and Button", text: "Turn the knob to change games or move. Press the button to play or pause." },
				{ x: 26.2, y: 72.8, label: "Oak Frame", text: "Solid oak on the front and all four sides." },
				{ x: 65.1, y: 31.8, label: "Desk Version", text: "One panel, 32 × 64 lights, in a 3D-printed case with a wood-look finish." },
			]
		),
		breakdown: arcadeBreakdown,
		atGlance: [
			["What it does", "A wall or desk LED frame for games, ambient art, a calendar, and information screens."],
			["What I designed", "The two enclosures, one-knob controls, and the wall frame’s C++ firmware."],
			["Verified so far", "63 firmware checks, 1,544 rotation and panel-layout combinations, and CAD clearance checks."],
		],
		nextCheckpoint: "Check panel mapping and encoder input on the first hardware setup, and test-print a desk-case joint for fit.",
		comparison: [
			["Display", "64 × 128 · four panels", "32 × 64 · one panel"],
			["Dimensions", "420 × 740 × 80 mm", "218 × 421 × 65 mm"],
			["Controller", "ESP32-WROOM-32", "Adafruit MatrixPortal S3"],
			["Construction", "Oak face on a metal frame", "3D-printed case with a wood-look face"],
		],
		screens: {
			title: "Screen Concepts",
			text: "Six designs for the display, animated in JavaScript for this page. The calendar uses today’s date in Toronto, and the scores and flights are sample data.",
			list: [
				screen("toronto-skyline", "Toronto Skyline"),
				screen("montreal-canadiens", "Montréal Canadiens"),
				screen("falling-blocks", "Falling Blocks"),
				screen("snake", "Snake"),
				screen("calendar", "Toronto Calendar"),
				screen("flights-overhead", "Flights Overhead"),
			],
		},
		detailImages: [
			detail(arcadeLayersSm, arcadeLayers, "Exploded render of the wall frame, from the oak face to the metal back"),
			detail(arcadeBackSm, arcadeBack, "Rear render of the wall frame with its cover off, showing the rails"),
			detail(arcadeDeskSm, arcadeDesk, "Exploded desk case showing the printed corners, feet, control plate, LED panel, and vented back"),
		],
	},
};

export const PLOTTER = {
	id: "whiteboard-plotter",
	kind: "Hardware",
	status: "design",
	title: "Whiteboard Plotter",
	stack: "Python, CadQuery, mechanical design, motion control",
	text: plotterBreakdown.lead,
	image: { ...row(plotterHeroSm, plotterHeroMd, "Drawing of the plotter, which has written “cole can code.” on its whiteboard"), clip: plotterHover },
	page: {
		description: "A machine designed to fit around a 48 × 36 inch whiteboard and draw on it with an ordinary marker. By Cole Spehar.",
		imageAlt: "A whiteboard reading “cole can code.”, with a motorised beam across it carrying a marker",
		motion: "writing",
		hero: hero(
			plotterHeroMd,
			plotterHero,
			"Drawing of a whiteboard reading “cole can code.”, with a frame of metal rails around it and a tall beam across it that carries a marker",
			[
				{ x: 7, y: 79.2, label: "Moving Beam", text: "Two motors slide it left and right, one at the top and one at the bottom." },
				{ x: 9.7, y: 34, label: "Pen Carriage", text: "A third motor runs the marker carriage up and down the beam." },
				{ x: 76.6, y: 19.8, label: "Printed Clips", text: "Eight of them hook over the edge of the board, so the rails line up with it." },
				{ x: 85.9, y: 33.8, label: "Controller", text: "Runs the motors, in a printed case at the right-hand side." },
				{ x: 9.9, y: 57.4, label: "Marker Dock", text: "The cap in the left bay is designed to seal the marker tip between drawings." },
			]
		),
		breakdown: plotterBreakdown,
		atGlance: [
			["What it does", "Clips around a 48 × 36 inch whiteboard and moves a standard dry-erase marker."],
			["What I designed", "A three-motor gantry, spring-loaded marker carriage, cap dock, and parametric CAD."],
			["Verified so far", "CAD travel and collision checks, export inspection, and a design review. Physical accuracy is a target."],
		],
		nextCheckpoint: "Measure the actual board, test-print a rim clip, and validate pen lift, docking, and line accuracy on a prototype.",
		drawingSteps: [
			["Prepare", "Convert the drawing’s paths into G-code and start with a clear board."],
			["Home", "The limit switches establish the starting position. The marker leaves the cap dock."],
			["Draw", "The beam moves horizontally, the carriage moves vertically, and the servo lifts between strokes."],
			["Dock", "The carriage returns the marker to the cap on the left."],
		],
		demo: {
			title: "Watch It Draw",
			text: "An animation of the planned motion. The marker leaves its dock, draws, and goes back. The calendar is this month’s, with past days checked off and today circled.",
			drawings: [
				{
					label: "Toronto Skyline", motion: "skyline",
					image: hero(plotterFrontMd, plotterFront, "Drawing of the plotter from the front, with the CN Tower, downtown Toronto and the waterfront on its whiteboard", undefined, 1080),
				},
				{
					label: "Monthly Calendar", motion: "calendar", dated: true,
					image: hero(plotterCalendarMd, plotterCalendar, "Drawing of the plotter from the front, with a month grid on its whiteboard", undefined, 1080),
				},
			],
		},
		detailImages: [
			detail(plotterPenSm, plotterPen, "Marker carriage render showing the holder, springs, and blue servo"),
			detail(plotterClipSm, plotterClip, "Printed clip locating the metal rail against the whiteboard rim"),
		],
	},
};
