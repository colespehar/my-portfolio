import React from "react";
import Layout from "./components/Layout.jsx";
import Hero from "./components/Hero.jsx";
import Work from "./sections/Work.jsx";
import Experience from "./sections/Experience.jsx";
import Personal from "./sections/Personal.jsx";
import About from "./sections/About.jsx";
import Contact from "./sections/Contact.jsx";
import ProjectPage from "./pages/ProjectPage.jsx";
import { PERSONAL } from "./data/projects.js";

/** `path` is the URL path. Each project with a `page` has its own HTML file. */
export default function App({ path }) {
	const project = PERSONAL.find((p) => p.page && path === `/projects/${p.id}/`);
	if (project) return <Layout><ProjectPage project={project} /></Layout>;
	return (
		<Layout>
			<Hero />
			<Work />
			<Experience />
			<Personal />
			<About />
			<Contact />
		</Layout>
	);
}
