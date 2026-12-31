import React from "react";
import Drawing from "../components/Drawings.jsx";
import FilmLink from "../components/FilmLink.jsx";
import Picture from "../components/Picture.jsx";
import { FEATURED, WORK } from "../data/projects.js";

function Card({ project, featured }) {
	const { id, role, title, text, stack, drawing, image, film } = project;
	const visual = drawing ? <Drawing name={drawing} /> : <Picture title={title} {...image} />;
	return (
		<article id={`work-${id}`} className={`card card-${id}${featured ? " featured" : ""}`}>
			{!featured && visual}
			<div className="card-text">
				<p className="role">{role}</p>
				<h3>{title}</h3>
				{text.map((line) => <p key={line}>{line}</p>)}
				<p className="stack">{stack}</p>
				{film && <FilmLink {...film} title={title} />}
			</div>
			{featured && visual}
		</article>
	);
}

export default function Work() {
	return (
		<section id="work">
			{/* Links to the old site's #projects still land here. */}
			<span id="projects" />
			<div className="wrap">
				<div className="section-head">
					<h2>Work</h2>
					<p>I was the lead or only developer on every one of these.</p>
				</div>
				{FEATURED.map((p) => <Card key={p.id} project={p} featured />)}
				<div className="grid">
					{WORK.map((p) => <Card key={p.id} project={p} />)}
				</div>
			</div>
		</section>
	);
}
