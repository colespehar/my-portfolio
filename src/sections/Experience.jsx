import React from "react";
import { EXPERIENCE } from "../data/profile.js";

export default function Experience() {
	return (
		<section id="experience">
			<div className="wrap">
				<h2 className="h2-small">Experience</h2>
				<div className="rows">
					{EXPERIENCE.map(({ when, title, where, text, current }) => (
						<div className={current ? "job current" : "job"} key={when}>
							<p className="when">{when}</p>
							<div>
								<h3>{title}</h3>
								<p className="stack">{where}</p>
							</div>
							{text && <p className="did">{text}</p>}
						</div>
					))}
				</div>
			</div>
		</section>
	);
}
