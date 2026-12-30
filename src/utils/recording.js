// A recording is one picture of an arcade screen: frames 10 to a row, played
// at 10 a second. Every frame is twice as tall as it is wide.
const COLUMNS = 10;
export const PER_SECOND = 10;

export function load(src) {
	return Object.assign(new Image(), { src });
}

export const isReady = (image) => image.complete && image.naturalWidth > 0;

export function drawFrame(context, sheet, n) {
	const { width, height } = context.canvas;
	const w = sheet.naturalWidth / COLUMNS;
	const h = w * 2;
	const frame = n % (COLUMNS * Math.round(sheet.naturalHeight / h));
	context.imageSmoothingEnabled = false;
	context.drawImage(sheet, (frame % COLUMNS) * w, Math.floor(frame / COLUMNS) * h, w, h, 0, 0, width, height);
}
