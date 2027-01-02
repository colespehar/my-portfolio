import React, { useEffect, useRef, useState } from "react";
import ErrorBoundary from "./ErrorBoundary.jsx";
import HeroMarker from "./HeroMarker.jsx";
import MotionToggle from "./MotionToggle.jsx";
import Terminal from "./Terminal.jsx";
import "./Hero.css";

export default function Hero() {
  const [motion, setMotion] = useState(false);
  const [paused, setPaused] = useState(false);
  const [arrived, setArrived] = useState(false);
  const stage = useRef(null);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (preference.matches || !("IntersectionObserver" in window)) return;

    setMotion(true);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.15) return;
      setArrived(true);
      observer.disconnect();
    }, { threshold: 0.15 });

    const handlePreference = () => {
      if (preference.matches) {
        observer.disconnect();
        setMotion(false);
      }
    };

    observer.observe(stage.current);
    preference.addEventListener("change", handlePreference);
    return () => {
      observer.disconnect();
      preference.removeEventListener("change", handlePreference);
    };
  }, []);

  return (
    <div className={`wrap hero${motion ? " hero-entrance" : ""}${paused ? " paused" : ""}`} id="hero">
      <div className="impact-copy">
        <h1 aria-label="cole can code.">
          <span aria-hidden="true">cole</span>
          <span aria-hidden="true">
            can<span className="struck">’t<HeroMarker active={motion} paused={paused} /></span>
          </span>
          <span aria-hidden="true">code.</span>
        </h1>
        <p>
          I’m <strong>Cole Spehar</strong>, a Full-Stack Software Developer in Toronto. I build tools that make complicated data easy to use,
          mostly in React, Next.js, Node.js, Supabase and AWS.
        </p>
        <div className="actions">
          <a className="button" href="#work">See My Work</a>
          <a className="link" href="#contact">Get in Touch</a>
          <MotionToggle paused={paused} onChange={setPaused} label="the headline and terminal" />
        </div>
      </div>
      <div className="terminal-stage" data-arrived={arrived} ref={stage}>
        <ErrorBoundary fallback={<div />}>
          <Terminal paused={paused || (motion && !arrived)} />
        </ErrorBoundary>
      </div>
    </div>
  );
}
