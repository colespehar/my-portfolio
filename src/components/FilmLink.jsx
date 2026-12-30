import React, { useRef, useState } from "react";

/** Opens a film in a dialog. Without JavaScript it is an ordinary link to the file. */
export default function FilmLink({ src, captions, label, title }) {
	const dialog = useRef(null);
	const pressedBackdrop = useRef(false);
	const [open, setOpen] = useState(false);
	const [failed, setFailed] = useState(false);

	const show = (e) => {
		if (e.ctrlKey || e.metaKey || e.shiftKey || !dialog.current.showModal) return;
		e.preventDefault();
		setFailed(false);
		setOpen(true);
		dialog.current.showModal();
	};
	const close = () => dialog.current.close();

	return (
		<>
			<a className="link" href={src} onClick={show} aria-label={label === "Watch" ? `Watch the ${title} film` : undefined}>
				{label}
			</a>
			{/* A click on the backdrop lands on the dialog itself. So does a drag that
			    ends there, so check that the press began on the backdrop too. */}
			<dialog
				ref={dialog}
				className="film"
				aria-label={`${title} film`}
				onClose={() => setOpen(false)}
				onPointerDown={(e) => {
					pressedBackdrop.current = e.target === e.currentTarget;
				}}
				onClick={(e) => e.target === e.currentTarget && pressedBackdrop.current && close()}
			>
				<div className="film-bar">
					<p>{title}</p>
					<button type="button" className="link" onClick={close}>Close</button>
				</div>
				{open && !failed && (
					<video src={src} controls autoPlay playsInline onError={() => setFailed(true)}>
						<track kind="captions" src={captions} srcLang="en" label="English" default />
					</video>
				)}
				{failed && (
					<p className="film-failed" role="alert">
						This film couldn’t load. <a href={src}>Open the file instead</a>.
					</p>
				)}
			</dialog>
		</>
	);
}
