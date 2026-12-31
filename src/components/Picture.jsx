import React, { useRef } from "react";
import MotionToggle from "./MotionToggle.jsx";
import { useScrollClip } from "../hooks/useScrollClip.js";

/** A project's picture. A `clip` is a short silent video that plays over it while it is on screen. */
export default function Picture({ title, position, clip, ...img }) {
	const video = useRef(null);
	const style = position && { objectPosition: position };
	const [paused, setPaused] = useScrollClip(video, clip);

	return (
		<div className="picture">
			<img {...img} loading="lazy" decoding="async" style={style} />
			{clip && (
				<>
					<video ref={video} src={clip} style={style} preload="none" muted loop playsInline disableRemotePlayback aria-hidden="true" tabIndex={-1} />
					<MotionToggle paused={paused} onChange={setPaused} label={`the ${title} preview`} />
				</>
			)}
		</div>
	);
}
