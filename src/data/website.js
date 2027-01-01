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
	text: "A prerendered React site with a working terminal and two machines animated live in the browser.",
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
		description: "How colecantcode.dev is designed and built: architecture, engineering decisions, code and tools. By Cole Spehar.",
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
		skills: [
			["Front End", "React components, hand-written CSS and responsive layouts"],
			["Graphics", "Canvas animation, SVG and pixel art"],
			["Performance", "Prerendered HTML, inlined styles and code loaded on demand"],
			["Accessibility", "Keyboard controls, captions and reduced-motion support"],
		],
		overview: "The goal was a portfolio that shows how I work as well as what I’ve made. It had to be quick to read, work without a mouse or sound, and be simple to extend. It’s built in React without a UI library, and the animations, the terminal and the page-building step are all custom code.",
		system: {
			text: "Each page is rendered to HTML when the site is built, so there is no server to run. React takes over once the page is on screen.",
			stages: [
				["Content", ["Project data files", "React components", "Pictures and films"]],
				["Build", ["Vite bundles the code", "Node script renders each page", "Checks stop a broken build"]],
				["Browser", ["Finished HTML shows first", "React adds interaction", "Canvas scenes load when needed"]],
			],
		},
		decisions: [
			["Render Ahead of Time", "Visitors can read a page before any JavaScript arrives, and search engines and link previews get complete content."],
			["Draw, Don’t Record", "The machines on the project pages are drawn by code. They stay sharp on any screen and can show live details, such as today’s date."],
			["Keep Content Out of the Layout", "Projects live in data files and share one page template, so adding one doesn’t mean designing another page."],
			["Design for Every Visitor", "Long animations can be paused, films have captions, and motion stops for anyone whose device asks for less."],
		],
		code: [
			["Terminal.jsx", "React", "A terminal with commands, history and a demo that gives way as soon as a visitor types."],
			["Snake.jsx", "React, Canvas", "The game inside the terminal, which can also play itself."],
			["src/machines", "JavaScript, Canvas", "Draws the arcade, its screens, the plotter and every line the plotter writes."],
			["useAnimation.js", "React hook", "Runs an animation only while it is on screen, and handles pausing and reduced motion."],
			["postbuild.mjs", "Node.js", "Writes each page’s HTML, styles and link preview, and updates the sitemap."],
		],
		verification: "ESLint checks the code. The build stops with a clear error if a home page section fails to render, a share picture is missing or the contact form isn’t set up, so those mistakes are caught before they can be published.",
		tools: [
			["Languages", "JavaScript, CSS, HTML"],
			["Libraries", "React 19, Lottie"],
			["Build", "Vite, Node.js, ESLint"],
			["Services and AI", "GitHub, Porkbun, Formspree and Claude Code"],
		],
	},
};
