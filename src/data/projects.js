import dashboard from "../assets/dashboard.webp";
import dashboardSm from "../assets/dashboard-768.webp";
import retirement from "../assets/retirement-chart.webp";
import cocktail from "../assets/cocktail.webp";
import cocktailSm from "../assets/cocktail-768.webp";
import interview from "../assets/interview-prep-img.webp";
import interviewSm from "../assets/interview-prep-img-768.webp";
import minimap from "../assets/minimaptrack.webp";
import minimapSm from "../assets/minimaptrack-768.webp";

// The two big cards. `drawing` names a component in components/Drawings.jsx and
// is used where there is no screenshot to show.
export const FEATURED = [
	{
		id: "inventory",
		role: "Sole developer, Grewal Guyatt",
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
		role: "Lead developer, Wellington-Altus",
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
		},
		film: { src: "/media/advisor-720p.mp4", label: "Watch the one-minute film" },
	},
];

export const WORK = [
	{
		id: "support",
		role: "Sole developer, Grewal Guyatt",
		title: "Support Portal",
		text: ["One place for staff to get help from IT, HR and finance."],
		stack: "Next.js, Supabase, moving to AWS",
		drawing: "portal",
	},
	{
		id: "etl",
		role: "Lead developer, Wellington-Altus",
		title: "AWS Glue ETL for Trade Data",
		text: [
			"An automated pipeline that takes in trade data from NBIN and checks it’s accurate before advisors see it.",
		],
		stack: "AWS Glue, Lambda, S3, CloudWatch, Athena, Redshift",
		drawing: "pipeline",
	},
	{
		id: "retirement",
		role: "Lead developer, Wellington-Altus",
		title: "Retirement Calculator",
		text: [
			"Advisors enter a client’s savings, contributions, interest rate and time frame, and it calculates how their retirement funds could grow.",
		],
		stack: "React, Chart.js, Bootstrap",
		image: { src: retirement, width: 782, height: 411, alt: "The retirement calculator’s growth chart" },
	},
];

const thumb = (sm, src, width, height, alt, position) => ({
	src,
	srcSet: `${sm} 768w, ${src} ${width}w`,
	sizes: "(max-width: 640px) 92vw, 267px",
	width,
	height,
	alt,
	position,
});

export const PERSONAL = [
	{
		id: "cocktail",
		title: "AI Cocktail Generator",
		stack: "React, Node.js, MongoDB",
		text: "Scan the bottles you have and it finds drinks you can make. My team won first place with it at Engineering Capstone Day.",
		image: thumb(cocktailSm, cocktail, 1280, 720, "The cocktail app beside a phone", "12% 50%"),
		film: { src: "/media/snapmix-720p.mp4", label: "Watch" },
		demo: "https://snapnmix.com/",
		code: "https://github.com/colespehar/snapnmix",
	},
	{
		id: "interview",
		title: "AI Interview Platform",
		stack: "Next.js, TypeScript, Firebase",
		text: "Practice job interviews out loud with an AI interviewer that gives you feedback.",
		image: thumb(interviewSm, interview, 1400, 785, "The PrepPal home screen", "50% 0"),
		demo: "https://preppal-ai-interview.vercel.app/sign-in",
		code: "https://github.com/colespehar/preppal_ai_interview",
	},
	{
		id: "minimap",
		title: "AI Mini-map Tracker",
		stack: "Python, computer vision",
		text: "Reads a Call of Duty minimap in real time to track movement, deaths and objectives.",
		image: thumb(minimapSm, minimap, 1400, 785, "The minimap tracker labelling players", "0 0"),
	},
];
