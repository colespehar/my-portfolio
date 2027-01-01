import arcadeHover from "../assets/clips/arcade-frame.mp4";
import plotterHover from "../assets/clips/whiteboard-plotter.mp4";
import arcadeHero from "../assets/projects/arcade-hero.webp";
import arcadeHeroMd from "../assets/projects/arcade-hero-960.webp";
import arcadeHeroSm from "../assets/projects/arcade-hero-480.webp";
import arcadeLayers from "../assets/projects/arcade-layers.webp";
import arcadeLayersSm from "../assets/projects/arcade-layers-720.webp";
import arcadeBack from "../assets/projects/arcade-back.webp";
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
	stack: "C++, ESP32, LED matrix, CAD",
	text: "A wood picture frame with an LED screen inside. It’s designed to play small arcade games, show the Toronto skyline, and display a calendar and flight information.",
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
		standing: "The design is at revision L.8 and nothing is built yet. The wall frame’s software runs and passes its tests on a computer, but hasn’t run on the real electronics. Next is measuring real parts and printing a small test piece to check the fit.",
		does: [
			["Plays Games", "Falling Blocks, Snake and others. Left alone, they’re designed to play themselves."],
			["Shows a Scene", "The Toronto skyline, animations and clocks."],
			["Keeps You Posted", "A calendar, hockey scores and flights overhead, once live data is connected."],
			["Fits Two Places", "A large oak frame for the wall and a small printed one for a desk."],
		],
		specs: [
			["Wall Size", "420 × 740 × 80 mm"],
			["Desk Size", "218 × 421 × 65 mm"],
			["Controllers", "ESP32 for the wall, Adafruit MatrixPortal S3 for the desk"],
			["Software", "C++, with 22 modes"],
		],
		screens: {
			title: "What It Shows",
			text: "Designs for six of its screens, drawn for this page rather than captured from its software. The calendar uses today’s date in Toronto. The hockey scores and the flights are examples, and live data isn’t connected yet.",
			list: [
				screen("toronto-skyline", "Toronto Skyline"),
				screen("montreal-canadiens", "Montréal Canadiens"),
				screen("falling-blocks", "Falling Blocks"),
				screen("snake", "Snake"),
				screen("calendar", "Toronto Calendar"),
				screen("flights-overhead", "Flights Overhead"),
			],
		},
		details: [
			{
				title: "Oak Outside, Metal Inside",
				text: "The wall frame comes apart in layers: oak face, oak sides, LED panels, metal frame and back cover. The metal frame is meant to carry the weight, so the oak only has to look good.",
				image: detail(arcadeLayersSm, arcadeLayers, "Render of the wall frame pulled apart into its layers"),
			},
			{
				title: "Room Behind the Screen",
				text: "Four screen panels sit on metal rails, with space behind them for the electronics and wiring. The back cover comes off, and its vents sit clear of the rails.",
				image: detail(arcadeBackSm, arcadeBack, "Render of the wall frame from behind with the cover off, showing its metal rails"),
			},
		],
		parts: [
			["LED panel, 64 × 32, 5 mm spacing", "4 for the wall, 1 for the desk", "The screen"],
			["ESP32 board", "1 for the wall", "Runs the wall frame"],
			["Adafruit MatrixPortal S3", "1 for the desk", "Runs the desk frame"],
			["Knob and button", "1 set each", "Changes games, moves, plays and pauses"],
			["Printed case corners", "4 for the desk"],
			["Smoked acrylic", "1 sheet for the wall"],
		],
		code: {
			list: [
				["Wall frame software", "C++. All 22 modes: games, animations and clocks."],
				["Tests", "Run the wall frame’s software on a computer, without the electronics."],
				["Drawings on this page", "JavaScript. The moving picture and the six screens above are drawn live in the browser."],
			],
			note: "Still to come: running it on the real boards and connecting live scores and flights.",
		},
		tools: [
			["Software", "C++ for the frame, JavaScript and Canvas for this page"],
			["Electronics", "ESP32 and Adafruit MatrixPortal S3 boards"],
			["Design", "CAD models of both frames"],
			["Making", "Oak for the wall frame, 3D printing for the desk one"],
		],
	},
};

export const PLOTTER = {
	id: "whiteboard-plotter",
	kind: "Hardware",
	status: "design",
	title: "Whiteboard Plotter",
	stack: "Python, CadQuery, 3D printing, stepper motors",
	text: "A machine that fits around a whiteboard and draws on it with an ordinary marker.",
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
		standing: "The design is at revision B.5 and nothing is built yet. A full review of it found 16 serious problems, mostly printed parts that don’t fit their screws or would hit bought parts the model leaves out. How it fixes to the wall isn’t designed yet either. Next is fixing those, then measuring the real whiteboard and printing two small samples to check the fit.",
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
		does: [
			["Fits Around a Board", "Rails clip to the edges of a 48 × 36 inch whiteboard."],
			["Moves a Marker", "Three motors and toothed belts will carry it left, right, up and down."],
			["Lifts and Presses", "A small servo and springs put the tip on the board and take it off."],
			["Parks Itself", "Between drawings the marker will go back to a dock at the left-hand side."],
		],
		specs: [
			["Board", "48 × 36 inches"],
			["Motors", "3 steppers and a small servo"],
			["Controller", "V1 Engineering Jackpot3"],
			["Parts So Far", "About C$984 before tax and shipping, with 5 items still to be priced"],
		],
		details: [
			{
				title: "A Spring Does the Pressing",
				text: "A small servo squeezes a spring, and the spring holds the marker against the board. Two more springs are there to lift it when the power goes off, instead of leaving a dot. The review showed that the springs picked so far would hold the marker off the board for good, so new ones have to be chosen.",
				image: detail(plotterPenSm, plotterPen, "Render of the pen carriage: a marker in an orange printed holder, with springs and a blue servo"),
			},
			{
				title: "Made to Measure",
				text: "The clips, rails and wood backers are drawn by a Python script from one file of measurements. When the real board turns out a few millimetres different, changing the numbers redraws the parts.",
				image: detail(plotterClipSm, plotterClip, "Render of an orange printed clip joining the metal rail to the edge of the whiteboard"),
			},
		],
		parts: [
			["Aluminium V-slot rail, 1500 mm", "5", "The frame, and the beam that crosses the board"],
			["Wheel kit", "3", "Roll the beam along the rails and the pen along the beam"],
			["NEMA 17 stepper motor", "3", "Two move the beam, one moves the pen"],
			["6 mm drive belt", "10 m", "Connects the motors to what they move"],
			["MG90S servo", "1", "Presses the marker down"],
			["Spring", "3", "One presses the marker, two lift it"],
			["Limit switch", "3", "Tell the controller where its starting corner is"],
			["Jackpot3 controller", "1", "Runs the motors and the servo"],
			["24 V power supply", "1", "Powers the controller and motors"],
			["Printed rim clip", "8", "Line the rails up with the board"],
			["Wood backer", "2", "Sit behind the top and bottom rails"],
		],
		code: {
			list: [
				["model.py", "Python. Reads the measurements, draws the clips, backers, dock base and controller case, and puts the whole machine together in 3D."],
				["15 part scripts", "Python. They draw the moving machine’s printed parts, such as the pen carrier, servo mount and belt clamps."],
				["motion.py", "Python. Places the motors, belts, wheels and beam for any pen position."],
				["review.py and verify.py", "Python. Move the machine through set positions to look for collisions, and reopen the exported files to check them."],
				["Build guide", "HTML and JavaScript, in one file. Twelve short video lessons, a price list that adds itself up and a place to record measurements."],
			],
			note: "Not written yet: the controller’s settings, and the software that turns a picture into pen moves. The drawings on this page are JavaScript animations.",
		},
		tools: [
			["Design", "Python and CadQuery, which draws 3D parts from code"],
			["3D Printing", "PETG plastic, with carbon-fibre PETG for the plate that carries the pen"],
			["Motor Control", "FluidNC, the open-source firmware the controller runs"],
			["Review", "Claude AI agents, which checked the parts, code and guide"],
		],
	},
};
