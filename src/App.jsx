import React, { useEffect, useState, Suspense } from "react";
import AOS from "aos";
import { Container } from "react-bootstrap";
import SiteNavbar from "./components/SiteNavbar.jsx";
import Hero from "./components/Hero.jsx";
import ScrollTop from "./components/ScrollTop.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";

const About = React.lazy(() => import("./sections/About.jsx"));
const Projects = React.lazy(() => import("./sections/Projects.jsx"));
const Contact = React.lazy(() => import("./sections/Contact.jsx"));

// Sits inside the Suspense boundary, so it mounts only once the sections exist.
function ScrollToHash() {
  useEffect(() => {
    // Already scrolled: the browser found the section in the prerendered HTML,
    // or the visitor has moved on. Do not pull them back.
    if (window.scrollY > 0) return;
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
  }, []);
  return null;
}

export default function App() {
  const [showTop, setShowTop] = useState(false);

  // data-bs-theme="dark" is set in index.html — the site is dark-only.
  useEffect(() => {
    AOS.init({
      duration: 700,
      once: true,
      offset: 60,
      easing: "ease-out-cubic",
      // WCAG 2.3.3: honour a reduced-motion preference.
      disable: () =>
        window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    });
  }, []);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 600);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <a href="#main" className="skip-link">Skip to main content</a>

      <SiteNavbar />

      <main id="main">
        <Hero />

        {/* One boundary each, so a section that fails leaves the others up. */}
        <ErrorBoundary>
          <Suspense fallback={<div style={{ minHeight: "100vh" }} />}>
            <ErrorBoundary><About /></ErrorBoundary>
            <ErrorBoundary><Projects /></ErrorBoundary>
            <ErrorBoundary><Contact /></ErrorBoundary>
            <ScrollToHash />
          </Suspense>
        </ErrorBoundary>
      </main>

      <footer className="py-4">
        <Container className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-2">
          <small className="text-body-secondary" suppressHydrationWarning>© {new Date().getFullYear()} Cole Spehar</small>
        </Container>
      </footer>

      {/* Only one Back to Top button, scroll-triggered */}
      <ScrollTop visible={showTop} />
    </>
  );
}
