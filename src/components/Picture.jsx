import React, { useRef } from "react";
import { useScrollClip } from "../hooks/useScrollClip.js";

/** A project picture. A `clip` is a short silent video that plays over it when visible. */
export default function Picture({ position, clip, ...img }) {
	const video = useRef(null);
	const style = position && { objectPosition: position };
	useScrollClip(video, clip);

	return (
		<div className="picture">
			<img {...img} loading="lazy" decoding="async" style={style} />
			{clip && <video ref={video} src={clip} style={style} preload="none" muted loop playsInline disableRemotePlayback aria-hidden="true" tabIndex={-1} />}
		</div>
	);
}
