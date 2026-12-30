// IMPORT ALL ASSETS (Vite will now include them in dist/assets/)
import advisorPic from "../assets/advisorpicture.webp";
import advisorPicSm from "../assets/advisorpicture-768.webp";

import awsImg from "../assets/aws.webp";

import retireImg from "../assets/retire.webp";
import retireImgSm from "../assets/retire-768.webp";

import interviewImg from "../assets/interview-prep-img.webp";
import interviewImgSm from "../assets/interview-prep-img-768.webp";

import snapmixImg from "../assets/snapnmix.webp";
import snapmixImgSm from "../assets/snapnmix-768.webp";

import minimapImg from "../assets/minimaptrack.webp";
import minimapImgSm from "../assets/minimaptrack-768.webp";

// `thumb` is a 768px copy for the cards; the modal shows the full-size image.
export const PROJECTS = [
	{
		id: 1,
		title: "Centralized Advisor Dashboard",
		category: "work",
		categorygroup: "WellingtonAccess",
		tags: [
			"React",
			"Chart.js",
			"Redshift",
			"AWS",
			"Bootstrap",
			"JavaScript",
			"UI/UX",
		],
		blurb:
			"A centralized advisor hub built with React, JavaScript, CSS, and Bootstrap to streamline access to onboarding trackers, advisor leaderboards, and hierarchy views. Includes interactive Chart.js performance visualizations and a fully responsive design backed by SQL-driven dashboards.",
		img: advisorPic,
		thumb: advisorPicSm,
		media: {
			type: "video",
			// Short silent clip for the muted hover preview; the modal keeps the
			// full-length video with audio.
			preview: "/media/advisor-preview.mp4",
			poster: advisorPic,
			modal: "/media/advisor-720p.mp4",
		},
		// Internal Wellington-Altus work — no public demo or repo to link to.
		links: {},
	},

	{
		id: 2,
		title: "AWS Glue ETL for Trade Data",
		category: "work",
		categorygroup: "Backend & Cloud",
		tags: ["AWS", "Glue", "Python", "S3", "Lambda", "Redshift"],
		blurb:
			"A fully automated ETL pipeline for processing NBIN trade data, using AWS Glue, S3, Lambda, Athena, and Redshift. Integrated validation logic ensured accurate and reliable delivery of clean trade data to advisor dashboards.",
		img: awsImg,
		media: {
			type: "image",
			poster: awsImg,
		},
	},

	{
		id: 3,
		title: "Retirement Decumulation Calculator",
		category: "work",
		categorygroup: "Frontend & UI",
		tags: ["React", "Bootstrap", "Chart.js", "Finance"],
		blurb:
			"An interactive platform built with React, Bootstrap, and Chart.js to help advisors manage retirement portfolios. Features data-driven fund visualizations, permission-based access controls, and responsive layouts for desktop and mobile.",
		img: retireImg,
		thumb: retireImgSm,
		media: {
			type: "image",
			poster: retireImg,
		},
	},

	{
		id: 4,
		title: "AI Interview Platform",
		category: "personal",
		categorygroup: "AI & Data",
		tags: ["Next.js", "TypeScript", "Firebase", "Google Gemini", "AI"],
		blurb:
			"An AI-powered interview preparation platform simulating real job interviews using Vapi voice agents and Google Gemini. Built with Next.js, Firebase, and Tailwind CSS for responsive design and integrated with shadcn/ui for a polished UI experience.",
		img: interviewImg,
		thumb: interviewImgSm,
		media: {
			type: "image",
			poster: interviewImg,
		},
		links: {
			github: "https://github.com/colespehar/preppal_ai_interview",
			demo: "https://preppal-ai-interview.vercel.app/sign-in",
		},
	},

	{
		id: 5,
		title: "AI Cocktail Generator",
		category: "personal",
		categorygroup: "AI & Data",
		tags: ["React", "Node.js", "MongoDB", "Google Cloud Vision", "AI"],
		blurb:
			"A full-stack web app that scans the ingredients you have and finds matching cocktail recipes. Built with React, Node.js, MongoDB, and the Google Cloud Vision API. Built with a team, it won 1st place at Engineering Capstone Day.",
		img: snapmixImg,
		thumb: snapmixImgSm,
		media: {
			type: "video",
			// Short silent clip for the muted hover preview; the modal keeps the
			// full-length video with audio.
			preview: "/media/snapmix-preview.mp4",
			poster: snapmixImg,
			modal: "/media/snapmix-720p.mp4",
		},
		links: {
			github: "https://github.com/colespehar/snapnmix",
			demo: "https://snapnmix.com/",
		},
	},

	{
		id: 6,
		title: "AI Mini-map Arrow Tracker",
		category: "personal",
		categorygroup: "AI & Data",
		tags: ["Python", "Computer Vision", "Analytics", "AI"],
		blurb:
			"A real-time minimap tracking system for Call of Duty gameplay, built with Python and computer vision. Detects player movement, death events, and objectives for advanced analytics and team performance review.",
		img: minimapImg,
		thumb: minimapImgSm,
		media: {
			type: "image",
			poster: minimapImg,
		},
		// No hosted demo or public repo yet — the card only renders buttons for
		// links that exist.
		links: {},
	},
];

export const ALL_TAG = "All";
