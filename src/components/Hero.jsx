import React, { useEffect, useState } from "react";
import Dial from "./Dial.jsx";

export default function Hero() {
	const [paused, setPaused] = useState(false);

	// One switch for every looping animation on the page (WCAG 2.2.2).
	useEffect(() => {
		document.documentElement.classList.toggle("paused", paused);
	}, [paused]);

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
					I’m a Full-Stack Software Developer in Toronto. I build tools that make complicated data easy to use,
					mostly in React, Next.js, Node.js, Supabase and AWS.
				</p>
				<div className="actions">
					<a className="button" href="#work">See for Yourself</a>
					<a className="link" href="#contact">Get in Touch</a>
					<button
						type="button"
						className="motion-toggle"
						aria-label={paused ? "Play animations" : "Pause animations"}
						onClick={() => setPaused(!paused)}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d={paused ? "M8 5l11 7-11 7z" : "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"} />
						</svg>
					</button>
				</div>
			</div>
			<Dial paused={paused} />
		</div>
	);
}
