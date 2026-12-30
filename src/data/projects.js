import { ARCADE, PLOTTER } from "./hardware.js";
import dashboard from "../assets/dashboard.webp";
import dashboardSm from "../assets/dashboard-768.webp";
import dashboardClip from "../assets/clips/dashboard.mp4";
import cocktailClip from "../assets/clips/cocktail.mp4";
import retirement from "../assets/retirement-chart.webp";
import cocktail from "../assets/cocktail.webp";
import cocktailXs from "../assets/cocktail-400.webp";
import cocktailSm from "../assets/cocktail-768.webp";
import interview from "../assets/interview-prep-img.webp";
import interviewXs from "../assets/interview-prep-img-400.webp";
import interviewSm from "../assets/interview-prep-img-768.webp";
import minimap from "../assets/minimaptrack.webp";
import minimapXs from "../assets/minimaptrack-400.webp";

// The two big cards. `drawing` names a component in components/Drawings.jsx and
// is used where there is no screenshot to show.
export const FEATURED = [
	{
		id: "inventory",
		role: "Sole Developer, Grewal Guyatt",
		title: "Inventory Management System",
		text: [
			"Shows who has what: every laptop, monitor, keyboard, mouse and app, with serial numbers.",
			"It also manages subscriptions and what they cost, tracks recycled electronics and logs every change.",
		],
		stack: "Next.js, Supabase, moving to AWS",
		drawing: "inventory",
	},
	{
		id: "dashboard",
		role: "Lead Developer, Wellington-Altus",
		title: "Centralized Advisor Dashboard",
		text: [
			"One home for the apps investment advisors and their associates use. It tracks client onboarding, ranks the top advisors and maps out the advisor hierarchy.",
		],
		stack: "React, Chart.js, SQL, Redshift",
		image: {
			src: dashboard,
			srcSet: `${dashboardSm} 768w, ${dashboard} 1280w`,
			sizes: "(max-width: 900px) 100vw, 820px",
			width: 1280,
			height: 720,
			alt: "The advisor dashboard, with charts for onboarding progress",
			clip: dashboardClip,
		},
		film: { src: "/media/advisor-720p.mp4", captions: "/media/advisor.en.vtt", label: "Watch the One-Minute Film" },
	},
];

export const WORK = [
	{
		id: "support",
		role: "Sole Developer, Grewal Guyatt",
		title: "Support Portal",
		text: ["One place for staff to get help from IT, HR and finance."],
		stack: "Next.js, Supabase, moving to AWS",
		drawing: "portal",
	},
	{
		id: "etl",
		role: "Lead Developer, Wellington-Altus",
		title: "AWS Glue ETL for Trade Data",
		text: [
			"An automated pipeline that takes in trade data from NBIN and checks it’s accurate before advisors see it.",
		],
		stack: "AWS Glue, Lambda, S3, CloudWatch, Athena, Redshift",
		drawing: "pipeline",
	},
	{
		id: "retirement",
		role: "Lead Developer, Wellington-Altus",
		title: "Retirement Calculator",
		text: [
			"Advisors enter a client’s savings, contributions, interest rate and time frame, and it calculates how their retirement funds could grow.",
		],
		stack: "React, Chart.js, Bootstrap",
		image: { src: retirement, width: 782, height: 411, alt: "The retirement calculator’s growth chart" },
	},
];

const thumb = (xs, sm, src, width, height, alt, position) => ({
	src,
	srcSet: `${xs} 400w, ${sm ? `${sm} 768w, ` : ""}${src} ${width}w`,
	sizes: "(max-width: 640px) 92vw, 237px",
	width,
	height,
	alt,
	position,
});

// A project with a `page` gets its own page at /projects/<id>/, and needs a
// 1200 x 630 share picture at public/og/<id>.jpg.
export const PERSONAL = [
	ARCADE,
	PLOTTER,
	{
		id: "cocktail",
		title: "AI Cocktail Generator",
		stack: "React, Node.js, MongoDB",
		text: "Scan the bottles you have and it finds drinks you can make. My team won first place with it at Engineering Capstone Day.",
		image: {
			...thumb(cocktailXs, cocktailSm, cocktail, 1280, 720, "The cocktail app beside a phone", "12% 50%"),
			clip: cocktailClip,
		},
		film: { src: "/media/snapmix-720p.mp4", captions: "/media/snapmix.en.vtt", label: "Watch" },
		code: "https://github.com/colespehar/snapnmix",
	},
	{
		id: "interview",
		title: "AI Interview Platform",
		stack: "Next.js, TypeScript, Firebase",
		text: "Practice job interviews out loud with an AI interviewer that gives you feedback.",
		image: thumb(interviewXs, interviewSm, interview, 1400, 1086, "The PrepPal home screen", "50% 0"),
		demo: "https://preppal-ai-interview.vercel.app/sign-in",
		code: "https://github.com/colespehar/preppal_ai_interview",
	},
	{
		id: "minimap",
		title: "AI Mini-Map Tracker",
		stack: "Python, computer vision",
		text: "Reads a Call of Duty minimap in real time to track movement, deaths and objectives.",
		image: thumb(minimapXs, null, minimap, 634, 582, "The minimap tracker labelling players, deaths and the hill"),
	},
];

const { image: dashboardImage } = FEATURED.find((p) => p.id === "dashboard");
const { image: cocktailImage } = PERSONAL.find((p) => p.id === "cocktail");
const still = ({ src, srcSet, width, height, alt }) => ({ src, srcSet, width, height, alt });

// The four links on the first screen, with the picture each one shows.
export const SELECTED = [
	{ id: "dashboard", title: "Centralized Advisor Dashboard", note: "Lead Developer, Wellington-Altus", href: "#work-dashboard", image: still(dashboardImage) },
	{ id: "inventory", title: "Inventory Management System", note: "Sole Developer, Grewal Guyatt", href: "#work-inventory", drawing: "inventory" },
	{ id: "cocktail", title: "AI Cocktail Generator", note: "First place, Engineering Capstone Day", href: "#personal-cocktail", image: still(cocktailImage) },
	{ id: "arcade", title: ARCADE.title, note: "In design, C++ and ESP32", href: `/projects/${ARCADE.id}/`, image: still(ARCADE.image) },
];
