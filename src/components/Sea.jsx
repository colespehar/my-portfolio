import React from "react";
import sea from "../assets/sea/sea.webp";
import shafts from "../assets/sea/shafts.webp";
import spray from "../assets/sea/spray.webp";

// Left edge, width, seconds to reach the surface and seconds already risen.
const BUBBLES = [
	["7%", 9, 19, 4],
	["38%", 16, 23, 15],
	["41%", 7, 17, 9],
	["52%", 11, 21, 2],
	["88%", 13, 25, 18],
	["93%", 7, 18, 6],
];

/** The water behind the hero: light from the surface, spray and a few bubbles. */
export default function Sea() {
	return (
		<div className="sea" aria-hidden="true">
			<img src={sea} alt="" width="1800" height="1125" fetchPriority="high" />
			<img src={shafts} alt="" className="shafts" width="900" height="562" />
			<img src={spray} alt="" className="spray" width="1200" height="900" />
			{BUBBLES.map(([x, size, time, risen]) => (
				<i key={x} className="bubble" style={{ "--x": x, "--size": `${size}px`, "--time": `${time}s`, "--wait": `-${risen}s` }} />
			))}
		</div>
	);
}
