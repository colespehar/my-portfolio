import React, { useState } from "react";
import MachineScene from "../components/MachineScene.jsx";
import Screens from "../components/Screens.jsx";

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

/** Short facts side by side. */
const Facts = ({ list }) => <dl>{list.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;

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

/** What goes in, what runs it and what comes out, left to right. */
const System = ({ stages }) => (
	<ol className="system">
		{stages.map(([name, items]) => (
			<li key={name}>
				<h3>{name}</h3>
				<ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
			</li>
		))}
	</ol>
);

export default function ProjectPage({ project }) {
	const { title, kind, text, page } = project;
	const { hero, skills, overview, system, demo, screens, details, decisions, specs, frames, code, verification, parts, tools } = page;
	return (
		<article className="wrap project">
			<a className="link" href="/#personal">All Projects</a>
			<header>
				<p className="kind">{kind}</p>
				<h1 className="h1-project">{title}</h1>
				<p className="lead">{text}</p>
			</header>
			<Annotated {...hero} motion={page.motion} />
			<Section id="overview" title="Overview">
				<p className="lead">{overview}</p>
			</Section>
			<Section id="skills" title="Skills Applied">
				<Facts list={skills} />
			</Section>
			<Section id="system" title="System Design">
				<p className="lead">{system.text}</p>
				<System stages={system.stages} />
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
			{details && (
				<Section id="how" title="Mechanical Design">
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
			)}
			<Section id="decisions" title="Engineering Decisions">
				<div className="decisions">
					{decisions.map(([name, why]) => <div key={name}><h3>{name}</h3><p>{why}</p></div>)}
				</div>
			</Section>
			{specs && (
				<Section id="specs" title="Specifications">
					<Facts list={specs} />
				</Section>
			)}
			<Section id="code" title="Software">
				{frames && (
					<>
						<p className="lead">{frames.text}</p>
						<ul className="screens frames">
							{frames.list.map(({ name, src }) => (
								<li key={name}>
									<div className="screen"><img src={src} alt="" width="64" height="128" loading="lazy" /></div>
									<span>{name}</span>
								</li>
							))}
						</ul>
					</>
				)}
				<dl className="code-list">
					{code.map(([name, language, body]) => (
						<div key={name}><dt>{name}<span>{language}</span></dt><dd>{body}</dd></div>
					))}
				</dl>
			</Section>
			{verification && (
				<Section id="verification" title="Verification">
					<p className="lead">{verification}</p>
				</Section>
			)}
			{parts && (
				<Section id="parts" title="Components">
					<table className="parts">
						<thead><tr><th scope="col">Part</th><th scope="col">Quantity</th></tr></thead>
						{parts.map(([group, list]) => (
							<tbody key={group}>
								<tr><th scope="rowgroup" colSpan={2}>{group}</th></tr>
								{list.map(([part, quantity, use]) => (
									<tr key={part}><td>{part}<span className="use">{use}</span></td><td>{quantity}</td></tr>
								))}
							</tbody>
						))}
					</table>
				</Section>
			)}
			<Section id="tools" title="Tools">
				<Facts list={tools} />
			</Section>
		</article>
	);
}
