// The drawing tools both machines share.
export const TAU = 2 * Math.PI;

const makeCanvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });
export { makeCanvas };

/** Random numbers that come out the same on every visit. */
export function randomFrom(seed) {
	return () => {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 4294967296;
	};
}

function makeGrain(random) {
	const canvas = makeCanvas(256, 256);
	const context = canvas.getContext("2d");
	const image = context.createImageData(256, 256);
	for (let k = 0; k < image.data.length; k += 4) {
		image.data.fill(random() < 0.5 ? 0 : 255, k, k + 3);
		image.data[k + 3] = random() * 25;
	}
	context.putImageData(image, 0, 0);
	return canvas;
}

export function makeWood() {
	const [width, height] = [370, 760];
	const random = randomFrom(1401);
	const canvas = makeCanvas(width, height);
	const context = canvas.getContext("2d");
	const image = context.createImageData(width, height);
	const bands = Array.from({ length: width }, random);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const u = x + 3 * Math.sin(y / 98 + x / 70) + 1.3 * Math.sin(y / 32 + x / 17);
			const band = bands[Math.min(width - 1, Math.max(0, Math.floor(u)))];
			const v =
				8 * Math.sin(u * 0.108) +
				5 * Math.sin(u * 0.31) +
				3 * Math.sin(u * 1.37) +
				9 * (band - 0.5) +
				4 * (random() - 0.5);
			image.data.set([141 + v * 1.9, 86 + v * 1.35, 49 + v * 0.85, 255], (y * width + x) * 4);
		}
	}
	context.putImageData(image, 0, 0);
	return canvas;
}

/** Shape helpers for one canvas. `scale` is how much its view is enlarged. */
export function brush(c, scale) {
	const grain = c.createPattern(makeGrain(randomFrom(1401)), "repeat");

	function linear(x, y, x2, y2, stops) {
		const gradient = c.createLinearGradient(x, y, x2, y2);
		stops.forEach(([at, color]) => gradient.addColorStop(at, color));
		return gradient;
	}
	function rect(x, y, w, h, fill) {
		c.fillStyle = fill;
		c.fillRect(x, y, w, h);
	}
	function round(x, y, w, h, r, fill, stroke) {
		c.beginPath();
		c.roundRect(x, y, w, h, r);
		if (fill) {
			c.fillStyle = fill;
			c.fill();
		}
		if (stroke) {
			c.strokeStyle = stroke;
			c.lineWidth = 1;
			c.stroke();
		}
	}
	function path(points, fill, stroke, width = 1) {
		c.beginPath();
		points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
		if (fill) {
			c.closePath();
			c.fillStyle = fill;
			c.fill();
		}
		if (stroke) {
			c.lineWidth = width;
			c.strokeStyle = stroke;
			c.stroke();
		}
	}
	const line = (x, y, x2, y2, color, width = 1) =>
		path(
			[
				[x, y],
				[x2, y2],
			],
			null,
			color,
			width,
		);
	function oval(x, y, rx, ry, color) {
		c.beginPath();
		c.ellipse(x, y, rx, ry, 0, 0, TAU);
		c.fillStyle = color;
		c.fill();
	}
	function glow(x, y, r, color) {
		const gradient = c.createRadialGradient(x, y, 0, x, y, r);
		gradient.addColorStop(0, color);
		gradient.addColorStop(1, "transparent");
		rect(x - r, y - r, r * 2, r * 2, gradient);
	}
	function screw(x, y, r = 3) {
		oval(x, y, r + 1, r + 1, "#1a2024");
		oval(x - 0.3, y - 0.35, r, r, "#9ca4a7");
		line(x - r * 0.55, y + r * 0.48, x + r * 0.55, y - r * 0.48, "#42494d", Math.max(0.8, r * 0.31));
		c.strokeStyle = "#d4dadd";
		c.lineWidth = 0.65;
		c.beginPath();
		c.arc(x, y, r - 0.3, Math.PI, 1.52 * Math.PI);
		c.stroke();
	}
	/** Sets the shadow for what is drawn next. Canvas shadows ignore the view's scale. */
	function shadow(color, blur, x, y) {
		c.shadowColor = color;
		c.shadowBlur = blur * scale;
		c.shadowOffsetX = x * scale;
		c.shadowOffsetY = y * scale;
	}
	/** A pattern of fine noise over everything. */
	function speckle(x, y, w, h, alpha) {
		c.globalAlpha = alpha;
		rect(x, y, w, h, grain);
		c.globalAlpha = 1;
	}
	return { linear, rect, round, path, line, oval, glow, screw, shadow, speckle };
}

/** Fits a framing, made for a picture 1920 wide, to the width it's drawn at. */
export const fit = ({ height, scale, centre }, width) => ({
	width,
	height: Math.round((height * width) / 1920),
	scale: (scale * width) / 1920,
	centre,
});

/**
 * Looks at part of the 1600 x 900 space the scenes are drawn in: `scale` times
 * bigger, with `centre` in the middle. The background never moves, so it is
 * painted once and copied.
 */
export function view({ width, height, scale, centre: [cx, cy] }, paintBackground) {
	const [left, top] = [width / 2 - cx * scale, height / 2 - cy * scale];
	const still = makeCanvas(width, height);
	const context = still.getContext("2d");
	context.setTransform(scale, 0, 0, scale, left, top);
	paintBackground(context, brush(context, scale));
	return {
		begin(c) {
			c.setTransform(1, 0, 0, 1, 0, 0);
			c.drawImage(still, 0, 0);
			c.setTransform(scale, 0, 0, scale, left, top);
		},
		/** A point in the scene, as percentages of the picture. */
		percent: ([x, y]) => [((x * scale + left) / width) * 100, ((y * scale + top) / height) * 100],
	};
}
