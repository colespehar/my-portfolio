import React, { useRef, useState } from "react";
import { Card, Badge, Button } from "react-bootstrap";
import { isRealLink } from "../utils/links.js";

export default function ProjectCard({ project, onOpen }) {
  const [hovered, setHovered] = useState(false);
  const videoRef = useRef(null);

  // `type: "video"` alone is not enough: check the file really is a video so the
  // poster is never swapped for a <video> that cannot render.
  const hasVideo =
    project.media?.type === "video" &&
    /\.(mp4|webm|ogg)$/i.test(project.media.preview ?? "");
  const still = project.thumb || project.media?.poster || project.img;

  const onEnter = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setHovered(true);
    if (hasVideo && videoRef.current) {
      videoRef.current.currentTime = 0;
      // play() rejects when autoplay is blocked or onLeave pauses it mid-load.
      videoRef.current.play()?.catch(() => {});
    }
  };

  const onLeave = () => {
    setHovered(false);
    if (hasVideo && videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0; // ✅ reset to avoid frozen frame
    }
  };

  // Moving between buttons inside the card is neither entering nor leaving it.
  // A null relatedTarget is focus coming back from the closed modal, which must
  // not start the preview.
  const onFocus = (e) => {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) onEnter();
  };
  const onBlur = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) onLeave();
  };

  return (
    <Card
      className="h-100 border-0 project-card"
      data-category={project.category}
      data-categorygroup={project.categorygroup}
      onClick={() => onOpen(project)}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onFocus={onFocus}
      onBlur={onBlur}
      // Clicking anywhere is a mouse shortcut for the Details button. Not a tab
      // stop, but focusable so the modal can hand focus back after a click.
      tabIndex={-1}
    >
      <div className="ratio ratio-16x9 overflow-hidden rounded-top media-wrap position-relative">
        {/* Base static image */}
        <img
          src={still}
          alt=""
          className={`w-100 h-100 object-fit-cover position-absolute top-0 start-0 transition-opacity ${hovered && hasVideo ? "opacity-0" : "opacity-100"
            }`}
          loading="lazy"
          decoding="async"
        />

        {/* Hover video */}
        {hasVideo && (
          <video
            ref={videoRef}
            className={`w-100 h-100 object-fit-cover position-absolute top-0 start-0 transition-opacity ${hovered ? "opacity-100" : "opacity-0"
              }`}
            src={project.media.preview}
            poster={still}
            muted
            playsInline
            loop
            preload="none"
            aria-hidden={!hovered}
          />
        )}

      </div>

      <Card.Body className="d-flex flex-column">
        {/* Tags sit under the title: side by side, a long tag cannot shrink and
            spills out of narrow cards. */}
        <Card.Title as="h4" className="h5 mb-0">{project.title}</Card.Title>
        <div className="project-card-tags d-flex gap-1 flex-wrap mt-2 mb-2">
          {project.tags.slice(0, 3).map((tg) => (
            <Badge key={tg} bg="secondary" pill>
              {tg}
            </Badge>
          ))}
          {project.tags.length > 3 && (
            <Badge bg="secondary" pill className="opacity-75">
              +{project.tags.length - 3}
            </Badge>
          )}
        </div>

        <div className="blurb-wrap clamped mt-auto">
          <p className="project-blurb mb-2">{project.blurb}</p>
          <span className="blurb-fade" aria-hidden="true" />
        </div>

        <div className="d-flex flex-wrap gap-2 card-actions">
          {/* Open externally, matching ProjectModal — following these in the
              same tab navigates the visitor off the portfolio entirely. */}
          {isRealLink(project.links?.demo) && (
            <Button
              size="sm"
              variant="outline-primary"
              href={project.links.demo}
              target="_blank"
              rel="noreferrer"
              aria-label={`${project.title} — live demo (opens in a new tab)`}
              onClick={(e) => e.stopPropagation()}
            >
              Demo
            </Button>
          )}
          {isRealLink(project.links?.github) && (
            <Button
              size="sm"
              variant="outline-secondary"
              href={project.links.github}
              target="_blank"
              rel="noreferrer"
              aria-label={`${project.title} — source code (opens in a new tab)`}
              onClick={(e) => e.stopPropagation()}
            >
              Code
            </Button>
          )}
          <Button
            size="sm"
            variant="secondary"
            aria-label={`Details — ${project.title}`}
            onClick={(e) => {
              e.stopPropagation();
              onOpen(project);
            }}
          >
            Details
          </Button>
        </div>
      </Card.Body>
    </Card>
  );
}