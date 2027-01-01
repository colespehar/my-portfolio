import React from "react";

const STATUS = { design: "In Design" };

export default function Status({ kind, status }) {
	return (
		<p className="status">
			{status && <span className={`state state-${status}`}>{STATUS[status]}</span>}
			<span>{kind}</span>
		</p>
	);
}
