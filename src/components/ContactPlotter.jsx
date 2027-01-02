import React, { useEffect, useRef, useState } from "react";
import MotionToggle from "./MotionToggle.jsx";
import { SKYLINE } from "../machines/skyline-plot.js";

const VIEW_X = 96;
const VIEW_Y = 85;
const VIEW_WIDTH = 737;
const VISIBLE_FRACTION = 0.35;
const RUN_MS = 6400;

const interpolate = (from, to, at) => ({
  x: from.x + (to.x - from.x) * at,
  y: from.y + (to.y - from.y) * at,
});

function buildMoves(paths) {
  const moves = [];
  let duration = 0;
  let previous;
  function add(weight, to, stroke) {
    duration += weight;
    moves.push({ end: duration, from: previous, to, stroke });
    previous = to;
  }
  for (const path of paths) {
    const length = path.getTotalLength();
    const start = path.getPointAtLength(0);
    const end = path.getPointAtLength(length);
    const travel = previous ? Math.hypot(start.x - previous.x, start.y - previous.y) : 175;
    add(13 + travel * 0.24, start);
    add(7 + length, end, { path, length });
  }
  add(260);
  return { moves, duration };
}

/** Draws once as it scrolls into view. Once it has finished, play draws it again. */
export default function ContactPlotter({ dock }) {
  const [paused, setPaused] = useState(true);
  const toggle = useRef(null);
  const drawing = useRef(null);
  const mechanism = useRef(null);

  useEffect(() => {
    const board = drawing.current;
    const machine = mechanism.current;
    const station = dock.current;
    const card = station.closest(".contact-plotter");
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const paths = board.querySelectorAll(".contact-skyline-ink path");
    let geometry;
    let pose = null; // Where the pen is, or null when it is parked.

    function measure() {
      const art = board.getBoundingClientRect();
      const frame = card.getBoundingClientRect();
      const cap = station.getBoundingClientRect();
      const scale = art.width / VIEW_WIDTH;
      const x = art.left - frame.left;
      const y = art.top - frame.top;
      const dockX = cap.left - frame.left + cap.width / 2;
      const dockY = cap.top - frame.top + 9;
      geometry = {
        x, y, scale,
        parked: { x: VIEW_X + (dockX - x) / scale, y: VIEW_Y + (dockY - y) / scale },
      };
      machine.style.setProperty("--art-top", `${Math.max(12, y - 14)}px`);
    }

    function paint(point, lifted) {
      pose = point;
      const { x, y, scale } = geometry;
      machine.style.setProperty("--plotter-x", `${x + (point.x - VIEW_X) * scale}px`);
      machine.style.setProperty("--plotter-y", `${y + (point.y - VIEW_Y) * scale}px`);
      machine.style.setProperty("--pen-lift", lifted ? "-5px" : "0px");
    }

    function park() {
      paint(geometry.parked, false);
      pose = null;
    }

    measure();
    park();

    const { moves, duration } = buildMoves(paths);
    let request = 0;
    let elapsed = 0;
    let previousFrame;
    let step = 0;
    let complete = true;
    let held = false;

    function start() {
      elapsed = 0;
      step = 0;
      complete = false;
      for (const { stroke } of moves) {
        if (!stroke) continue;
        stroke.path.style.opacity = 0;
        stroke.path.style.strokeDasharray = stroke.length;
        stroke.path.style.strokeDashoffset = stroke.length;
      }
    }

    function run() {
      cancelAnimationFrame(request);
      previousFrame = undefined;
      measure();
      station.dataset.drawing = "";
      request = requestAnimationFrame(tick);
    }

    function finish() {
      complete = true;
      cancelAnimationFrame(request);
      setPaused(true);
      for (const path of paths) {
        path.style.removeProperty("opacity");
        path.style.removeProperty("stroke-dasharray");
        path.style.removeProperty("stroke-dashoffset");
      }
      measure();
      park();
      delete station.dataset.drawing;
    }

    function tick(now) {
      elapsed += previousFrame === undefined ? 0 : Math.min(80, now - previousFrame);
      previousFrame = now;
      if (elapsed >= RUN_MS) {
        finish();
        return;
      }

      const position = duration * (elapsed / RUN_MS);
      while (position >= moves[step].end) {
        const { stroke } = moves[step++];
        if (stroke) {
          stroke.path.style.opacity = 1;
          stroke.path.style.strokeDashoffset = 0;
        }
      }
      const { from, to, end, stroke } = moves[step];
      const start = moves[step - 1]?.end ?? 0;
      const fraction = (position - start) / (end - start);

      if (stroke) {
        const length = stroke.length * fraction;
        stroke.path.style.opacity = Number(length > 0);
        stroke.path.style.strokeDashoffset = stroke.length - length;
        paint(stroke.path.getPointAtLength(length), false);
      } else {
        const eased = fraction * fraction * (3 - 2 * fraction);
        paint(interpolate(from ?? geometry.parked, to ?? geometry.parked, eased), true);
      }
      request = requestAnimationFrame(tick);
    }

    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(request);
      if (entry.intersectionRatio >= VISIBLE_FRACTION && !complete && !held) run();
    }, { threshold: VISIBLE_FRACTION });

    toggle.current = (pause) => {
      held = pause;
      setPaused(pause);
      if (pause) {
        cancelAnimationFrame(request);
        return;
      }
      if (complete) start();
      run();
    };

    if (!preference.matches) {
      start();
      setPaused(false);
    }

    const onResize = () => {
      measure();
      if (pose) paint(pose, false);
      else park();
    };
    const handlePreference = () => {
      if (preference.matches) finish();
    };
    observer.observe(board);
    window.addEventListener("resize", onResize);
    preference.addEventListener("change", handlePreference);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", onResize);
      preference.removeEventListener("change", handlePreference);
      finish();
    };
  }, [dock]);

  return (
    <>
      <div className="contact-art">
        <svg ref={drawing} viewBox="96 85 737 375" aria-hidden="true" focusable="false">
          <g className="contact-skyline-ink">
            {SKYLINE.map((path) => <path key={path} d={path} />)}
          </g>
        </svg>
        <MotionToggle paused={paused} onChange={(pause) => toggle.current(pause)} label="the plotter drawing" />
      </div>
      <div ref={mechanism} className="contact-mechanism" aria-hidden="true">
        <div className="contact-gantry"><i /><i /></div>
        <svg className="contact-carriage" viewBox="-19 -47 38 48" focusable="false">
          <rect x="-17" y="-40" width="34" height="30" rx="5" fill="#20394c" stroke="#8aa6b9" />
          <path d="M-12-33H12M-12-16H12" fill="none" stroke="#577487" />
          <circle cx="-11" cy="-34" r="1.6" fill="#b7ccd8" />
          <circle cx="11" cy="-34" r="1.6" fill="#b7ccd8" />
          <g className="contact-marker">
            <rect x="-4.5" y="-43" width="9" height="34" rx="2" fill="#8eb8ce" stroke="#0b2133" />
            <path d="M-2.4-40v28" stroke="#c4e6f4" strokeWidth="1.5" />
            <path d="M-4-10H4L1 0H-1Z" fill="#d2edf5" stroke="#183246" strokeWidth=".75" />
          </g>
          <path d="M-7-23H7V-19H-7Z" fill="#45687e" stroke="#a7c4d1" strokeWidth=".7" />
        </svg>
      </div>
    </>
  );
}
