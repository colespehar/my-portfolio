import React, { useEffect, useRef } from "react";
import { useHoverClip } from "../hooks/useHoverClip.js";

/**
 * A project picture: black and white until its card is hovered. Touch screens
 * have no hover, so there the picture turns to colour while mid-screen. A `clip`
 * is a short silent video that plays over the picture on hover.
 */
export default function Picture({ position, clip, ...img }) {
	const frame = useRef(null);
	const video = useRef(null);
	const style = position && { objectPosition: position };
	useHoverClip(video);

	useEffect(() => {
		if (!window.matchMedia("(hover: none)").matches) return;
		const seen = new IntersectionObserver(
			([entry]) => entry.target.closest(".card, .row").classList.toggle("in-colour", entry.isIntersecting),
			{ rootMargin: "-28% 0px" }
		);
		seen.observe(frame.current);
		return () => seen.disconnect();
	}, []);

	return (
		<div className="picture" ref={frame}>
			<img {...img} loading="lazy" decoding="async" style={style} />
			{clip && <video ref={video} src={clip} style={style} preload="none" muted loop playsInline disableRemotePlayback aria-hidden="true" tabIndex={-1} />}
		</div>
	);
}
