import React from "react";
import Dial from "./Dial.jsx";

export default function Hero() {
	return (
		<div className="wrap hero" id="hero">
			<div>
				{/* Screen readers get the corrected version. */}
				<h1 aria-label="Cole can code.">
					<span aria-hidden="true">Cole</span>
					<span aria-hidden="true">
						can
						<span className="struck">
							’t
							<svg viewBox="0 0 100 100" preserveAspectRatio="none">
								<defs>
									<linearGradient id="brass" x1="0" y1=".4" x2="1" y2=".6">
										<stop offset="0" />
										<stop offset=".2" />
										<stop offset=".5" />
										<stop offset=".86" />
										<stop offset="1" />
									</linearGradient>
								</defs>
								<path pathLength="1" vectorEffect="non-scaling-stroke" d="M4 34L92 20L10 56L96 46L14 78L98 68" />
							</svg>
						</span>
					</span>
					<span aria-hidden="true">code.</span>
				</h1>
				<p>
					I’m a full-stack software developer in Toronto. I build tools that make complicated data easy to use,
					mostly in React, Next.js, Node.js, Supabase and AWS.
				</p>
				<div className="actions">
					<a className="button" href="#work">See for yourself</a>
					<a className="link" href="#contact">Get in touch</a>
				</div>
			</div>
			<Dial />
		</div>
	);
}
