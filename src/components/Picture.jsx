import React, { useRef } from "react";
import { useHoverClip } from "../hooks/useHoverClip.js";

/** A project picture. A `clip` is a short silent video that plays over it on hover. */
export default function Picture({ position, clip, ...img }) {
	const video = useRef(null);
	const style = position && { objectPosition: position };
	useHoverClip(video);

	return (
		<div className="picture">
			<img {...img} loading="lazy" decoding="async" style={style} />
			{clip && <video ref={video} src={clip} style={style} preload="none" muted loop playsInline disableRemotePlayback aria-hidden="true" tabIndex={-1} />}
		</div>
	);
}
