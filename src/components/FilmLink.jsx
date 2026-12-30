import React, { useRef, useState } from "react";

/** Opens a film in a dialog. Without JavaScript it is an ordinary link to the file. */
export default function FilmLink({ src, label, title }) {
	const dialog = useRef(null);
	const [open, setOpen] = useState(false);

	const show = (e) => {
		if (e.ctrlKey || e.metaKey || e.shiftKey || !dialog.current.showModal) return;
		e.preventDefault();
		setOpen(true);
		dialog.current.showModal();
	};
	const close = () => dialog.current.close();

	return (
		<>
			<a className="link" href={src} onClick={show} aria-label={label === "Watch" ? `Watch the ${title} film` : undefined}>
				{label}
			</a>
			{/* A click on the backdrop lands on the dialog itself. */}
			<dialog
				ref={dialog}
				className="film"
				aria-label={`${title} film`}
				onClose={() => setOpen(false)}
				onClick={(e) => e.target === e.currentTarget && close()}
			>
				<div className="film-bar">
					<p>{title}</p>
					<button type="button" className="link" onClick={close}>Close</button>
				</div>
				{open && <video src={src} controls autoPlay playsInline />}
			</dialog>
		</>
	);
}
