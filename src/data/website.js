import hero from "../assets/projects/website-hero.webp";
import heroMd from "../assets/projects/website-hero-960.webp";
import heroSm from "../assets/projects/website-hero-480.webp";

const ALT = "The home page: “cole can’t code.” with the ’t scribbled out, beside a terminal listing projects";

// This site. Its picture is a screenshot of the home page, so retake it when that changes.
export const WEBSITE = {
	id: "website",
	kind: "Web",
	title: "This Website",
	stack: "React, Vite, Canvas, plain CSS",
	text: "The site you’re on, with a terminal you can type in and machines that draw themselves in the browser.",
	code: "https://github.com/colespehar/my-portfolio",
	image: {
		src: heroMd,
		srcSet: `${heroSm} 480w, ${heroMd} 960w`,
		sizes: "(max-width: 640px) 92vw, 237px",
		width: 960,
		height: 540,
		alt: ALT,
		position: "0 50%",
	},
	page: {
		description: "How colecantcode.dev is made: what it does, the code behind it and the tools used. By Cole Spehar.",
		imageAlt: ALT,
		hero: {
			src: hero,
			srcSet: `${heroMd} 960w, ${hero} 1920w`,
			sizes: "(max-width: 1240px) 94vw, 1184px",
			width: 1920,
			height: 1080,
			alt: ALT,
			callouts: [
				{ x: 30, y: 34, label: "Headline", text: "An SVG line scribbles out the ’t. Screen readers hear “cole can code.”" },
				{ x: 94, y: 16, label: "Terminal", text: "It types by itself until you use it. Try help, or snake to play a game." },
				{ x: 32, y: 81.5, label: "Pause Button", text: "Stops the headline and the terminal. Other long animations have one too." },
				{ x: 82, y: 93, label: "Pattern", text: "Bikes, watches and golf clubs, all one small repeating SVG." },
			],
		},
		does: [
			["Shows My Work", "Work, personal projects and experience, with short films and a page for each bigger project."],
			["Draws Machines Live", "The arcade frame and the plotter are drawn by code as you watch, not played from a video."],
			["Loads Fast", "Every page arrives as finished HTML, so you can read it before any JavaScript does."],
			["Works for Everyone", "Captions on the films, keyboard controls, and no motion for people who turn it off."],
		],
		code: {
			list: [
				["Terminal.jsx and Snake.jsx", "The home page terminal, its commands and its game."],
				["src/machines", "JavaScript and Canvas. Draws the arcade, its screens, the plotter and everything the plotter writes."],
				["src/data", "The words, parts and pictures for every project. Adding a project mostly means adding to these files."],
				["postbuild.mjs", "Node.js. Turns each page into its own HTML file, with its styles and share picture, and updates the sitemap."],
				["global.css", "All of the styling, written by hand with no UI library."],
			],
		},
		tools: [
			["Libraries", "React 19 and Lottie, for the three drawings under Interests"],
			["Build", "Vite, Node.js and ESLint"],
			["Services", "GitHub for the code, Porkbun for hosting and Formspree for the contact form"],
			["AI Help", "Claude Code, for building and reviewing changes"],
		],
	},
};
