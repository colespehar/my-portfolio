import React from "react";
import Terminal from "./Terminal.jsx";

export default function Hero() {
	return (
		<div className="wrap hero" id="hero">
			<div>
				{/* Screen readers get the corrected version. */}
				<h1 aria-label="cole can code.">
					<span aria-hidden="true">cole</span>
					<span aria-hidden="true">
						can
						<span className="struck">
							’t
							<svg viewBox="0 0 100 100" preserveAspectRatio="none">
								<path pathLength="1" vectorEffect="non-scaling-stroke" d="M4 34L92 20L10 56L96 46L14 78L98 68" />
							</svg>
						</span>
					</span>
					<span aria-hidden="true">code.</span>
				</h1>
				<p>
					I’m a Full-Stack Software Developer in Toronto. I build tools that make complicated data easy to use,
					mostly in React, Next.js, Node.js, Supabase and AWS.
				</p>
				<div className="actions">
					<a className="button" href="#work">See My Work</a>
					<a className="link" href="#contact">Get in Touch</a>
				</div>
			</div>
			<Terminal />
		</div>
	);
}
