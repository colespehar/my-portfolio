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
import plotterPen from "../assets/projects/plotter-pen.webp";
import plotterPenSm from "../assets/projects/plotter-pen-720.webp";
import plotterClip from "../assets/projects/plotter-clip.webp";
import plotterClipSm from "../assets/projects/plotter-clip-720.webp";
import blocks from "../assets/projects/screen-blocks.png";
import snake from "../assets/projects/screen-snake.png";
import life from "../assets/projects/screen-life.png";
import bricks from "../assets/projects/screen-bricks.png";
import cross from "../assets/projects/screen-cross.png";
import maze from "../assets/projects/screen-maze.png";
import sand from "../assets/projects/screen-sand.png";
import lava from "../assets/projects/screen-lava.png";
import toronto from "../assets/projects/screen-toronto.png";
import cycles from "../assets/projects/screen-cycles.png";
import tiles from "../assets/projects/screen-tiles.png";
import rain from "../assets/projects/screen-rain.png";
import hockey from "../assets/projects/screen-hockey.png";
import team from "../assets/projects/screen-team.png";
import clock from "../assets/projects/screen-clock.png";
import pong from "../assets/projects/screen-pong.png";
import shooter from "../assets/projects/screen-shooter.png";
import pictures from "../assets/projects/screen-pictures.png";
// Recordings of the same screens.
import hockeyMoving from "../assets/projects/moving-hockey.png";
import teamMoving from "../assets/projects/moving-team.png";
import clockMoving from "../assets/projects/moving-clock.png";
import picturesMoving from "../assets/projects/moving-pictures.png";
import blocksMoving from "../assets/projects/moving-blocks.png";
import snakeMoving from "../assets/projects/moving-snake.png";
import lifeMoving from "../assets/projects/moving-life.png";
import bricksMoving from "../assets/projects/moving-bricks.png";
import pongMoving from "../assets/projects/moving-pong.png";
import crossMoving from "../assets/projects/moving-cross.png";
import mazeMoving from "../assets/projects/moving-maze.png";
import sandMoving from "../assets/projects/moving-sand.png";
import lavaMoving from "../assets/projects/moving-lava.png";
import torontoMoving from "../assets/projects/moving-toronto.png";
import cyclesMoving from "../assets/projects/moving-cycles.png";
import shooterMoving from "../assets/projects/moving-shooter.png";
import tilesMoving from "../assets/projects/moving-tiles.png";
import rainMoving from "../assets/projects/moving-rain.png";

const row = (sm, md, alt) => ({
	src: md,
	srcSet: `${sm} 480w, ${md} 960w`,
	sizes: "(max-width: 640px) 92vw, 237px",
	width: 960,
	height: 600,
	alt,
});
const hero = (md, lg, alt, callouts) => ({
	src: lg,
	srcSet: `${md} 960w, ${lg} 1920w`,
	sizes: "(max-width: 1240px) 94vw, 1184px",
	width: 1920,
	height: 1200,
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

// Neither machine is built yet. The pictures are renders of the CAD models, and
// the text says "designed to" or "will" for anything that has not been tested.
export const ARCADE = {
	id: "arcade-frame",
	kind: "Hardware",
	status: "design",
	title: "Living Arcade Frame",
	stack: "C++, ESP32, LED matrix, CAD",
	text: "A wood picture frame with an LED screen inside. It plays small arcade games, draws the Toronto skyline and tells the time.",
	image: { ...row(arcadeHeroSm, arcadeHeroMd, "Renders of the wall and desk arcade frames"), clip: arcadeHover },
	page: {
		description: "An LED arcade in a picture frame, designed in a wall size and a desk size, with 22 games, animations and clocks. By Cole Spehar.",
		imageAlt: "A large oak frame showing a pixel Toronto skyline, beside a small one showing a brick-breaker game",
		motion: "arcade",
		hero: hero(
			arcadeHeroMd,
			arcadeHero,
			"Render of a large oak frame showing a pixel Toronto skyline, beside a small frame showing a brick-breaker game",
			[
				{ x: 33.5, y: 29.8, label: "Wall Screen", text: "Four LED panels stacked into one screen, 64 × 128 lights." },
				{ x: 53.4, y: 82.4, label: "Knob and Button", text: "Turn the knob to change games or move. Press the button to play or pause." },
				{ x: 25.2, y: 69.4, label: "Oak Frame", text: "Solid oak on the front and all four sides." },
				{ x: 67.1, y: 42.3, label: "Desk Version", text: "One panel, 32 × 64 lights, in a 3D-printed case with a wood-look finish." },
			]
		),
		standing: "The design is at revision L.8 and nothing is built yet. The wall frame’s software runs and passes its tests on a computer, but hasn’t run on the real electronics. Next is measuring real parts and printing a small test piece to check the fit.",
		specs: [
			["Wall Size", "420 × 740 × 80 mm"],
			["Desk Size", "218 × 421 × 65 mm"],
			["Controllers", "ESP32 for the wall, Adafruit MatrixPortal S3 for the desk"],
			["Software", "C++, with 22 modes"],
		],
		screens: {
			title: "What It Shows",
			text: "Eighteen of the 22 modes. The wall frame’s own code drew these, running on a computer, with the games playing themselves. The hockey and team cards show whatever text you send them, so the ones here are examples. Live scores aren’t connected yet.",
			list: [
				[toronto, "Toronto Skyline", torontoMoving],
				[hockey, "Hockey Card", hockeyMoving],
				[bricks, "Brick Breaker", bricksMoving],
				[tiles, "Number Tiles", tilesMoving],
				[snake, "Snake", snakeMoving],
				[blocks, "Falling Blocks", blocksMoving],
				[cross, "Lane Crosser", crossMoving],
				[cycles, "Light Cycles", cyclesMoving],
				[life, "Game of Life", lifeMoving],
				[maze, "Maze", mazeMoving],
				[lava, "Lava", lavaMoving],
				[rain, "Rain", rainMoving],
				[sand, "Hourglass", sandMoving],
				[team, "Team Card", teamMoving],
				[clock, "Clock", clockMoving],
				[pong, "Pong", pongMoving],
				[shooter, "Space Shooter", shooterMoving],
				[pictures, "Pictures", picturesMoving],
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
			["LED panel, 64 × 32, 5 mm spacing", "4 for the wall, 1 for the desk"],
			["ESP32 board", "1 for the wall"],
			["Adafruit MatrixPortal S3", "1 for the desk"],
			["Knob and button", "1 set each"],
			["Printed case corners", "4 for the desk"],
			["Smoked acrylic", "1 sheet for the wall"],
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
	image: { ...row(plotterHeroSm, plotterHeroMd, "Render of the plotter fitted around a whiteboard"), clip: plotterHover },
	page: {
		description: "A machine designed to fit around a 48 × 36 inch whiteboard and draw on it with an ordinary marker. By Cole Spehar.",
		imageAlt: "A whiteboard with a motorised beam across it, carrying a marker",
		motion: "plotter",
		hero: hero(
			plotterHeroMd,
			plotterHero,
			"Render of a whiteboard with metal rails above and below it, and a tall beam between them that carries a marker",
			[
				{ x: 49.4, y: 27.1, label: "Moving Beam", text: "Two motors slide it left and right, one at the top and one at the bottom." },
				{ x: 52.4, y: 51, label: "Pen Carriage", text: "A third motor runs it up and down the beam." },
				{ x: 71.8, y: 13.6, label: "Printed Clips", text: "Eight of them hook over the edge of the board, so the rails line up with it." },
				{ x: 19, y: 51, label: "Pen Dock", text: "Caps the marker between drawings so it doesn’t dry out." },
				{ x: 83.8, y: 25, label: "Controller", text: "Runs the motors, in a printed case beyond the rails." },
			]
		),
		standing: "Everything is modelled except how it fixes to the wall, and nothing is built yet. Next is measuring the real whiteboard, then printing two small samples to check that the clips and the controller case fit.",
		demo: {
			title: "Watch It Draw",
			text: "An animation of the planned motion, made from the CAD model. The beam goes left and right, the pen goes up and down along it, and between them they move the marker across the board.",
		},
		specs: [
			["Board", "48 × 36 inches"],
			["Motors", "3 steppers and a small servo"],
			["Controller", "V1 Engineering Jackpot3"],
			["Parts So Far", "About $984 before tax, with 5 items still to be priced"],
		],
		details: [
			{
				title: "A Spring Does the Pressing",
				text: "A small servo squeezes a spring, and the spring holds the marker against the board. Two more springs are there to pull it away again, so losing power should lift the pen instead of leaving a dot.",
				image: detail(plotterPenSm, plotterPen, "Render of the pen carriage: a marker in an orange printed holder, with springs and a blue servo"),
			},
			{
				title: "Made to Measure",
				text: "The clips, rails and wood backers are drawn by a Python script from one file of measurements. When the real board turns out a few millimetres different, changing the numbers redraws the parts.",
				image: detail(plotterClipSm, plotterClip, "Render of an orange printed clip joining the metal rail to the edge of the whiteboard"),
			},
		],
		parts: [
			["Aluminium rail, 1500 mm", "5"],
			["Wheel kit", "3"],
			["NEMA 17 stepper motor", "3"],
			["6 mm drive belt", "10 m"],
			["MG90S servo", "1"],
			["Limit switch", "3"],
			["Jackpot3 controller", "1"],
			["Printed rim clip", "8"],
			["Wood backer", "2"],
		],
	},
};
