import React, { useState } from "react";
import MachineScene from "../components/MachineScene.jsx";
import Screens from "../components/Screens.jsx";
import Status from "../components/Status.jsx";

/** Numbers on the picture match the list under it, so it works without JavaScript. */
function Annotated({ callouts, motion, ...img }) {
	return (
		<div className="annotated">
			<div className="plate">
				<img {...img} fetchPriority="high" />
				<MachineScene name={motion} label="the main picture" />
				{callouts.map(({ x, y, label }, i) => (
					<a key={label} href={`#part-${i + 1}`} aria-label={`${i + 1}: ${label}`} style={{ left: `${x}%`, top: `${y}%` }}>{i + 1}</a>
				))}
			</div>
			<ol className="callouts">
				{callouts.map(({ label, text }, i) => (
					<li key={label} id={`part-${i + 1}`}>
						<b>{label}</b> <span>{text}</span>
					</li>
				))}
			</ol>
		</div>
	);
}

function Section({ id, title, children }) {
	return (
		<section aria-labelledby={id}>
			<h2 id={id} className="h2-small">{title}</h2>
			{children}
		</section>
	);
}

function DrawingDemo({ drawings }) {
	const [selected, setSelected] = useState(0);
	const [held, setHeld] = useState(false); // Paused stays paused in the next drawing.
	const { motion, image, label, dated } = drawings[selected];
	return (
		<>
			<div className="drawing-demo-choices" role="group" aria-label="Whiteboard drawing">
				{drawings.map(({ motion, label }, index) => (
					<button key={motion} type="button" aria-pressed={index === selected} onClick={() => setSelected(index)}>
						{label}
					</button>
				))}
			</div>
			<div className="plate">
				<img {...image} loading="lazy" decoding="async" />
				<MachineScene key={motion} name={motion} label={`the ${label} drawing`} held={held} onPause={setHeld} dated={dated} />
			</div>
		</>
	);
}

export default function ProjectPage({ project }) {
	const { title, kind, status, text, stack, page } = project;
	const { hero, standing, specs, demo, screens, details, parts } = page;
	return (
		<article className="wrap project">
			<a className="link" href="/#personal">All Projects</a>
			<header>
				<Status kind={kind} status={status} />
				<h1 className="h1-project">{title}</h1>
				<p className="lead">{text}</p>
				<p className="stack">{stack}</p>
			</header>
			<Annotated {...hero} motion={page.motion} />
			<Section id="standing" title="Where It Stands">
				<p className="lead">{standing}</p>
			</Section>
			{demo && (
				<Section id="demo" title={demo.title}>
					<p className="lead">{demo.text}</p>
					<DrawingDemo drawings={demo.drawings} />
				</Section>
			)}
			{screens && (
				<Section id="screens" title={screens.title}>
					<p className="lead">{screens.text}</p>
					<Screens list={screens.list} />
				</Section>
			)}
			<Section id="how" title="How It Works">
				<div className="details">
					{details.map(({ title: name, text: body, image }) => (
						<div className="detail" key={name}>
							<img {...image} loading="lazy" decoding="async" />
							<div>
								<h3>{name}</h3>
								<p>{body}</p>
							</div>
						</div>
					))}
				</div>
			</Section>
			<Section id="specs" title="Specs">
				<dl>{specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
			</Section>
			<Section id="parts" title="Main Parts">
				<table>
					<thead><tr><th scope="col">Part</th><th scope="col">Quantity</th></tr></thead>
					<tbody>{parts.map(([p, n]) => <tr key={p}><td>{p}</td><td>{n}</td></tr>)}</tbody>
				</table>
			</Section>
		</article>
	);
}
