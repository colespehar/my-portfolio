import React, { useEffect, useRef, useState } from "react";
import MotionToggle from "./MotionToggle.jsx";
import { paintStroke, planContactDrawing } from "../machines/contact-form-plot.js";

const VISIBLE_FRACTION = 0.18;
const RUN_MS = 10100;

export default function ContactPlotter({ card, dock, form }) {
  const [controls, setControls] = useState(null);
  const actions = useRef(null);
  const buttons = useRef(null);
  const drawing = useRef(null);
  const guides = useRef(null);
  const strokes = useRef(null);
  const mechanism = useRef(null);

  useEffect(() => {
    const canvas = drawing.current;
    const guideLayer = guides.current;
    const inkLayer = strokes.current;
    const machine = mechanism.current;
    const station = dock.current;
    const panel = card.current;
    const contactForm = form.current;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let autoPending = !preference.matches;
    let visible = false;
    let ready = false;
    let held = false;
    let disposed = false;
    let plan;
    let drawnSize;
    let request = 0;
    let elapsed = 0;
    let previousFrame;
    let step = 0;

    function panelSize() {
      const { width, height } = panel.getBoundingClientRect();
      return `${width} ${height}`;
    }

    function dockPosition() {
      const cap = station.getBoundingClientRect();
      const bounds = panel.getBoundingClientRect();
      return { x: cap.left + cap.width / 2 - bounds.left, y: cap.top + 9 - bounds.top };
    }

    function paint({ x, y }, lifted) {
      machine.style.setProperty("--plotter-x", `${x}px`);
      machine.style.setProperty("--plotter-y", `${y}px`);
      machine.style.setProperty("--pen-lift", lifted ? "-5px" : "0px");
    }

    function finish(updateControls = true) {
      cancelAnimationFrame(request);
      for (const group of plan?.groups ?? []) group.element.classList.remove("plot-pending");
      guideLayer.replaceChildren();
      inkLayer.replaceChildren();
      plan = undefined;
      held = false;
      delete station.dataset.drawing;
      paint(dockPosition(), false);
      // "Show form now" is about to go, so keep keyboard focus beside it.
      if (buttons.current?.contains(document.activeElement)) {
        buttons.current.querySelector("button").focus({ preventScroll: true });
      }
      if (updateControls) setControls(preference.matches ? null : "ready");
    }

    function start() {
      autoPending = false;
      if (preference.matches) return;
      drawnSize = panelSize();
      plan = planContactDrawing(panel, contactForm, canvas, guideLayer, inkLayer, dockPosition());
      for (const group of plan.groups) group.element.classList.add("plot-pending");
      elapsed = 0;
      step = 0;
      held = false;
      station.dataset.drawing = "";
      run();
    }

    function run() {
      cancelAnimationFrame(request);
      previousFrame = undefined;
      setControls("drawing");
      if (visible) request = requestAnimationFrame(tick);
    }

    function tick(now) {
      elapsed += previousFrame === undefined ? 0 : Math.min(95, now - previousFrame);
      previousFrame = now;
      const { moves, time } = plan;
      const current = elapsed * time / RUN_MS;
      while (step < moves.length && current >= moves[step].end) {
        const { path, reveal } = moves[step++];
        if (path) paintStroke(path, 1);
        if (reveal) {
          for (const stroke of reveal.paths) stroke.ink.remove();
          reveal.element.classList.remove("plot-pending");
        }
      }

      if (step === moves.length) {
        finish();
        return;
      }
      const move = moves[step];
      const first = moves[step - 1]?.end ?? 0;
      const progress = (current - first) / (move.end - first);
      if (move.path) {
        paint(paintStroke(move.path, progress), false);
      } else if (move.at) {
        paint(move.at, false);
      } else {
        const eased = progress * progress * (3 - 2 * progress);
        paint({
          x: move.from.x + (move.to.x - move.from.x) * eased,
          y: move.from.y + (move.to.y - move.from.y) * eased,
        }, true);
      }
      request = requestAnimationFrame(tick);
    }

    paint(dockPosition(), false);
    if (!("IntersectionObserver" in window)) return;

    function maybeStart() {
      if (visible && ready && autoPending) start();
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= VISIBLE_FRACTION;
      if (!visible) {
        cancelAnimationFrame(request);
      } else if (plan && !held) {
        run();
      } else {
        maybeStart();
      }
    }, { threshold: VISIBLE_FRACTION });

    actions.current = {
      toggle(pause) {
        if (pause) {
          held = true;
          cancelAnimationFrame(request);
          setControls("paused");
        } else if (plan) {
          held = false;
          run();
        } else {
          start();
        }
      },
      skip() {
        autoPending = false;
        finish();
      },
    };

    function handleFocus(event) {
      if ((plan || autoPending) && event.target.closest("form, .contact-links")) actions.current.skip();
    }
    function handleResize() {
      // A phone's address bar sliding away resizes the window but not the card.
      if (plan && panelSize() === drawnSize) return;
      if (plan) finish();
      else paint(dockPosition(), false);
    }
    function handlePreference() {
      autoPending = false;
      finish();
    }

    observer.observe(panel);
    panel.addEventListener("focusin", handleFocus);
    window.addEventListener("resize", handleResize);
    preference.addEventListener("change", handlePreference);
    Promise.resolve(document.fonts?.ready).then(() => {
      if (disposed) return;
      ready = true;
      if (!preference.matches) setControls("ready");
      maybeStart();
    });

    return () => {
      disposed = true;
      observer.disconnect();
      panel.removeEventListener("focusin", handleFocus);
      window.removeEventListener("resize", handleResize);
      preference.removeEventListener("change", handlePreference);
      actions.current = null;
      finish(false);
    };
  }, [card, dock, form]);

  return (
    <>
      <div ref={buttons} className="contact-drawing-controls" hidden={!controls}>
        <MotionToggle paused={controls !== "drawing"} onChange={(pause) => actions.current?.toggle(pause)} label="the plotter drawing" />
        {(controls === "drawing" || controls === "paused") && (
          <button type="button" className="link" onClick={() => actions.current?.skip()}>Show form now</button>
        )}
      </div>
      <svg ref={drawing} className="contact-drawing-board" aria-hidden="true" focusable="false">
        <g ref={guides} visibility="hidden" />
        <g ref={strokes} />
      </svg>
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
