import React, { useEffect, useState } from "react";
import Dial from "./Dial.jsx";
import MotionToggle from "./MotionToggle.jsx";
import Sea from "./Sea.jsx";

const SCRIBBLE = "M4 34L92 20L10 56L96 46L14 78L98 68";

export default function Hero() {
	const [paused, setPaused] = useState(false);

	// One switch for every looping animation on the page (WCAG 2.2.2).
	useEffect(() => {
		document.documentElement.classList.toggle("paused", paused);
	}, [paused]);

	return (
		<div className="hero" id="hero">
			<Sea />
			<div className="wrap">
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
										<linearGradient id="steel" x1="0" y1=".4" x2="1" y2=".6">
											<stop offset="0" />
											<stop offset=".2" />
											<stop offset=".5" />
											<stop offset=".86" />
											<stop offset="1" />
										</linearGradient>
									</defs>
									<path className="under" pathLength="1" vectorEffect="non-scaling-stroke" d={SCRIBBLE} />
									<path pathLength="1" vectorEffect="non-scaling-stroke" d={SCRIBBLE} />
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
						<MotionToggle paused={paused} onChange={setPaused} />
					</div>
				</div>
				<div className="stand"><Dial paused={paused} /></div>
			</div>
		</div>
	);
}
