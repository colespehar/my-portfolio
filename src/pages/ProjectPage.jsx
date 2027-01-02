import React, { useState } from "react";
import MachineScene from "../components/MachineScene.jsx";
import Screens from "../components/Screens.jsx";
import Status from "../components/Status.jsx";
import "./ProjectPage.css";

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
	const [replays, setReplays] = useState(0);
	const [held, setHeld] = useState(false); // Paused stays paused in the next drawing.
	const { motion, image, label, dated } = drawings[selected];
	return (
		<>
			<div className="drawing-demo-choices" role="group" aria-label="Whiteboard drawing">
				{drawings.map(({ motion, label }, index) => (
					<button key={motion} type="button" aria-pressed={index === selected} onClick={() => {
						setSelected(index);
						setReplays(0);
					}}>
						{label}
					</button>
				))}
				<button className="drawing-replay" type="button" onClick={() => {
					setHeld(false);
					setReplays((count) => count + 1);
				}}>Replay drawing</button>
			</div>
			<div className="plate">
				<img {...image} loading="lazy" decoding="async" />
				<MachineScene key={`${motion}-${replays}`} name={motion} label={`the ${label} drawing`} held={held} onPause={setHeld} dated={dated} replay={replays > 0} />
			</div>
		</>
	);
}

function Terms({ entries, className }) {
	return (
		<dl className={className}>
			{entries.map(([term, description]) => (
				<div key={term}><dt>{term}</dt><dd>{description}</dd></div>
			))}
		</dl>
	);
}

function AtGlance({ entries, hasDrawing }) {
	return (
		<section className="at-a-glance" aria-labelledby="at-a-glance">
			<h2 id="at-a-glance">At a Glance</h2>
			<Terms entries={entries} className="glance-terms" />
			<nav className="project-jumps" aria-label="On this page">
				<a className="link" href={hasDrawing ? "#demo" : "#screens"}>{hasDrawing ? "Watch it draw" : "See screen concepts"}</a>
				<a className="link" href="#verification">What’s verified</a>
				<a className="link" href="#reference">Build reference</a>
			</nav>
		</section>
	);
}

function FrameComparison({ rows }) {
	return (
		<Section id="wall-and-desk" title="Wall vs. Desk">
			<table className="frame-comparison">
				<thead><tr><th scope="col">Feature</th><th scope="col">Wall frame</th><th scope="col">Desk frame</th></tr></thead>
				<tbody>
					{rows.map(([feature, wall, desk]) => (
						<tr key={feature}><th scope="row">{feature}</th><td>{wall}</td><td>{desk}</td></tr>
					))}
				</tbody>
			</table>
		</Section>
	);
}

function BuildReference({ specs, parts, software, tools, skills }) {
	return (
		<Section id="reference" title="Build Reference">
			<div className="project-reference">
				<section aria-labelledby="specs">
					<h3 id="specs">Specifications</h3>
					<Terms entries={specs} />
				</section>
				<section aria-labelledby="parts">
					<h3 id="parts">Components</h3>
					<table className="project-parts">
						<thead><tr><th scope="col">Part</th><th scope="col">Quantity</th></tr></thead>
						{parts.map(([group, rows]) => (
							<tbody key={group}>
								<tr><th scope="rowgroup" colSpan={2}>{group}</th></tr>
								{rows.map(([part, quantity, note]) => (
									<tr key={part}><td>{part}{note && <span>{note}</span>}</td><td>{quantity}</td></tr>
								))}
							</tbody>
						))}
					</table>
				</section>
				<section aria-labelledby="code">
					<h3 id="code">Software</h3>
					<dl className="project-code">
						{software.map(([name, language, description]) => (
							<div key={name}><dt>{name} <span>{language}</span></dt><dd>{description}</dd></div>
						))}
					</dl>
				</section>
				<section aria-labelledby="tools">
					<h3 id="tools">Tools</h3>
					<Terms entries={tools} />
				</section>
				<section aria-labelledby="skills">
					<h3 id="skills">Skills Applied</h3>
					<Terms entries={skills} />
				</section>
			</div>
		</Section>
	);
}

export default function ProjectPage({ project }) {
	const { title, kind, status, text, stack, page } = project;
	const { hero, demo, screens, detailImages, atGlance, comparison, drawingSteps, nextCheckpoint, breakdown } = page;
	const { overview, systemText, system, details, decisions, verification } = breakdown;
	return (
		<article className="wrap project">
			<a className="link" href="/#personal">All Projects</a>
			<header>
				<Status kind={kind} status={status} />
				<h1 className="h1-project">{title}</h1>
				<p className="lead">{text}</p>
				<p className="stack">{stack}</p>
			</header>
			<AtGlance entries={atGlance} hasDrawing={Boolean(demo)} />
			<Annotated {...hero} motion={page.motion} />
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
			{comparison && <FrameComparison rows={comparison} />}
			<Section id="overview" title="The Design Brief">
				<p className="lead">{overview}</p>
			</Section>
			<Section id="system" title={drawingSteps ? "From Drawing to Marker Movement" : "How It Works"}>
				<p className="lead">{systemText}</p>
				{drawingSteps && (
					<ol className="project-steps">
						{drawingSteps.map(([step, detail]) => (
							<li key={step}><h3>{step}</h3><p>{detail}</p></li>
						))}
					</ol>
				)}
				<ul className="project-system">
					{system.map(([name, items]) => (
						<li key={name}><h3>{name}</h3><ul>{items.map((item) => <li key={item}>{item}</li>)}</ul></li>
					))}
				</ul>
			</Section>
			<Section id="how" title="Mechanical Design">
				<div className="details">
					{details.map(([name, body], index) => (
						<div className="detail" key={name}>
							<img {...detailImages[index]} loading="lazy" decoding="async" />
							<div><h3>{name}</h3><p>{body}</p></div>
						</div>
					))}
				</div>
			</Section>
			<Section id="decisions" title="Engineering Decisions">
				<div className="project-decisions">
					{decisions.map(([name, body]) => <div key={name}><h3>{name}</h3><p>{body}</p></div>)}
				</div>
			</Section>
			<Section id="verification" title="What’s Verified">
				<p className="lead">{verification}</p>
				<p className="project-checkpoint"><strong>Next prototype check</strong> {nextCheckpoint}</p>
			</Section>
			<BuildReference {...breakdown} />
		</article>
	);
}
