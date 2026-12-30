import React from "react";
import FilmLink from "../components/FilmLink.jsx";
import Picture from "../components/Picture.jsx";
import { PERSONAL } from "../data/projects.js";

export default function Personal() {
	return (
		<section id="personal">
			<div className="wrap">
				<h2 className="h2-small">On My Own Time</h2>
				<div className="rows">
					{PERSONAL.map(({ id, title, stack, text, image, film, demo, code }) => (
						<article className="row" key={id}>
							<Picture {...image} />
							<div>
								<h3>{title}</h3>
								<p className="stack">{stack}</p>
							</div>
							<p>{text}</p>
							{(film || demo || code) && (
								<div className="row-links">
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
					))}
				</div>
			</div>
		</section>
	);
}
