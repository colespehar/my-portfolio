import React, { useEffect, useRef } from "react";

const STROKE = "M5 35Q41 25 94 20L11 56Q44 46 96 45L14 78Q56 66 95 68";
const ENTRANCE = { x: 138, y: -12 };
const DEPARTURE = { x: 143, y: 25 };
const DELAY = 1980;
const APPROACH = 620;
const DRAW = 1430;
const EXIT = 580;
const FINISH = APPROACH + DRAW;

function glide(from, to, progress) {
  const eased = progress * progress * (3 - 2 * progress);
  return { x: from.x + (to.x - from.x) * eased, y: from.y + (to.y - from.y) * eased };
}

export default function HeroMarker({ active, paused }) {
  const guide = useRef(null);
  const ink = useRef(null);
  const marker = useRef(null);
  const playhead = useRef(0);

  useEffect(() => {
    const path = ink.current;
    const pen = marker.current;

    if (!active) {
      path.setAttribute("d", STROKE);
      path.style.removeProperty("opacity");
      pen.style.removeProperty("opacity");
      return;
    }
    if (paused || playhead.current >= DELAY + FINISH + EXIT) return;

    const track = guide.current;
    const length = track.getTotalLength();
    const first = track.getPointAtLength(0);
    const last = track.getPointAtLength(length);
    const points = [];
    for (let distance = 0; distance < length; distance += 1) {
      const point = track.getPointAtLength(distance);
      points.push(`${point.x.toFixed(2)} ${point.y.toFixed(2)}`);
    }

    let request = 0;
    let previous;

    function pose({ x, y }, angle, opacity) {
      pen.setAttribute("transform", `translate(${x} ${y}) rotate(${angle})`);
      pen.style.opacity = opacity;
    }

    function frame(now) {
      playhead.current += previous === undefined ? 0 : Math.min(80, now - previous);
      previous = now;
      const time = playhead.current - DELAY;

      if (time >= FINISH) {
        path.setAttribute("d", STROKE);
        path.style.opacity = 1;
        if (time >= FINISH + EXIT) {
          pen.style.opacity = 0;
          return;
        }
        const progress = (time - FINISH) / EXIT;
        pose(glide(last, DEPARTURE, progress), -40 - 15 * progress, 1 - progress);
      } else if (time >= APPROACH) {
        const distance = length * (time - APPROACH) / DRAW;
        const tip = track.getPointAtLength(distance);
        const trail = points.slice(0, Math.floor(distance) + 1).join(" L");
        path.setAttribute("d", `M${trail} L${tip.x} ${tip.y}`);
        path.style.opacity = 1;
        pose(tip, -39 + 3 * Math.sin(time / 120), 1);
      } else if (time >= 0) {
        const progress = time / APPROACH;
        pose(glide(ENTRANCE, first, progress), -53 + 14 * progress, Math.min(1, progress * 3));
      }

      request = requestAnimationFrame(frame);
    }

    request = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(request);
  }, [active, paused]);

  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path ref={guide} visibility="hidden" d={STROKE} />
      <path ref={ink} className="hero-marker-ink" vectorEffect="non-scaling-stroke" d={STROKE} />
      <g ref={marker} className="hero-marker">
        <polygon points="0,0 9,-4 11,4 0,2" fill="#57c7ff" stroke="#081624" strokeWidth="1" />
        <polygon points="8,-4 20,-8 21,8 9,4" fill="#7692a6" stroke="#0c2030" strokeWidth="1" />
        <rect x="17" y="-8" width="85" height="16" rx="5" fill="#172b3b" stroke="#7b9eaf" strokeWidth="1.3" />
        <rect x="20" y="-7" width="13" height="14" fill="#57c7ff" />
        <rect x="36" y="-4" width="47" height="2" rx="1" fill="#9ab8c7" opacity=".65" />
        <rect x="89" y="-7" width="10" height="14" rx="2" fill="#345468" />
        <rect x="46" y="2" width="24" height="2" rx="1" fill="#6c8a9a" />
      </g>
    </svg>
  );
}
