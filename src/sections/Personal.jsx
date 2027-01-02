import React from "react";
import FilmLink from "../components/FilmLink.jsx";
import Picture from "../components/Picture.jsx";
import Status from "../components/Status.jsx";
import { PERSONAL } from "../data/projects.js";

const GROUPS = [
	["Built", PERSONAL.filter((p) => p.status !== "design")],
	["On the Drawing Board", PERSONAL.filter((p) => p.status === "design")],
].filter(([, list]) => list.length);

function Row({ id, title, kind, status, stack, text, image, film, demo, code, page }) {
	const url = page && `/projects/${id}/`;
	return (
		<article className="row" id={`personal-${id}`}>
			<Picture title={title} {...image} />
			<div>
				<h4>{url ? <a href={url}>{title}</a> : title}</h4>
				{status && <Status kind={kind} status={status} />}
				<p className="stack">{stack}</p>
			</div>
			<p>{text}</p>
			{(film || demo || code || url) && (
				<div className="row-links">
					{url && <a className="link" href={url} aria-label={`See the Design: ${title}`}>See the Design</a>}
					{film && <FilmLink {...film} title={title} />}
					{demo && (
						<a className="link" href={demo} target="_blank" rel="noreferrer" aria-label={`Try It: ${title}`}>Try It</a>
					)}
					{code && (
						<a className="link" href={code} target="_blank" rel="noreferrer" aria-label={`Code for ${title}`}>Code</a>
					)}
				</div>
			)}
		</article>
	);
}

export default function Personal() {
	return (
		<section id="personal">
			<div className="wrap">
				<h2 className="h2-small">On My Own Time</h2>
				{GROUPS.map(([name, list]) => (
					<div className="group" key={name}>
						<h3 className="group-name">{name}</h3>
						<div className="rows">{list.map((p) => <Row key={p.id} {...p} />)}</div>
					</div>
				))}
			</div>
		</section>
	);
}
