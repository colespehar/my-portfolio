import React from "react";
import { SKILLS } from "../data/profile.js";

export default function About() {
	return (
		<section id="about">
			<div className="wrap">
				<div className="about">
					<h2 className="h2-small">The complicated part stays behind the scenes.</h2>
					<div>
						<p>
							At Grewal Guyatt, I’m building an inventory management system and a support portal for IT, HR and
							finance. Before that, in wealth management, I built a dashboard that brings advisors’ onboarding,
							rankings and performance into one place, a retirement calculator, and the AWS pipeline that checks
							trade data before it reaches them.
						</p>
						<p>
							Away from the keyboard, I’m usually cycling, golfing or busy with watches: collecting, wearing,
							building and reading about them. I’m always learning.
						</p>
					</div>
				</div>
				<dl>
					{SKILLS.map(([name, list]) => (
						<div key={name}>
							<dt>{name}</dt>
							<dd>{list}</dd>
						</div>
					))}
				</dl>
			</div>
		</section>
	);
}
