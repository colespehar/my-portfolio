export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (t) => {
	t = clamp(t);
	return t * t * (3 - 2 * t);
};

// Drawing on a grid of lights, 64 across and 128 down.
const W = 64;
export const TAU = Math.PI * 2;
export const ink = "#0b1421",
	ice = "#eaf2ed",
	muted = "#8ba6b0",
	mint = "#5ce7bb",
	gold = "#ffbd70",
	rose = "#ff6780",
	blue = "#68a9ff";

// Letters 3 lights wide and 5 tall. Each digit is one row, read as binary.
const glyph = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.-/+";
const bits =
	"75755 65656 74447 65556 74647 74644 74557 55755 72227 11157 55655 44447 57755 57775 75557 75744 75573 75655 74217 72222 55557 55552 55775 55255 55222 71247 75557 26227 71747 71717 55711 74717 74757 71111 75757 75717 02020 00002 00700 11244 02720".split(
		" ",
	);
export let ctx;
/** Everything below draws here until it is called again. */
export function drawOn(context) {
	ctx = context;
	title = null;
}
export const floor = Math.floor;
export const mod = (n, m) => ((n % m) + m) % m;
export const mix = (a, b, t) => a + (b - a) * t;
export const hash = (a, b = 0) => mod(Math.sin(a * 78.233 + b * 39.093) * 43758.5453, 1);
export function box(x, y, w, h, c) {
	ctx.fillStyle = c;
	ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
export function line(x, y, x2, y2, c, thickness = 1) {
	const n = Math.max(1, Math.ceil(Math.hypot(x2 - x, y2 - y)));
	for (let i = 0; i <= n; i++) box(mix(x, x2, i / n), mix(y, y2, i / n), thickness, thickness, c);
}
export function disk(x, y, r, c) {
	for (let j = -r; j <= r; j++) {
		const half = floor(Math.sqrt(r * r - j * j));
		box(x - half, y + j, half * 2 + 1, 1, c);
	}
}
export function outline(x, y, w, h, c) {
	box(x, y, w, 1, c);
	box(x, y + h - 1, w, 1, c);
	box(x, y, 1, h, c);
	box(x + w - 1, y, 1, h, c);
}
export function text(s, x, y, k = 1, c = ice) {
	for (const ch of String(s).toUpperCase()) {
		const pattern = bits[glyph.indexOf(ch)] || "00000";
		for (let row = 0; row < 5; row++)
			for (let col = 0; col < 3; col++) if (Number(pattern[row]) & (4 >> col)) box(x + col * k, y + row * k, k, k, c);
		x += 4 * k;
	}
}
export const centered = (s, y, k = 1, c = ice) => text(s, floor((W - (4 * String(s).length - 1) * k) / 2), y, k, c);
export function gradient(y, y2, colors) {
	const grad = ctx.createLinearGradient(0, y, 0, y2);
	colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c));
	box(0, y, 64, y2 - y, grad);
}
/** The last header drawn, for the desk to write again at its own size. */
export let title;
export function header(name, value, accent = mint) {
	title = { name, accent };
	box(0, 0, 64, 128, ink);
	box(4, 6, 2, 5, accent);
	text(name, 9, 6, 1, accent);
	if (value) text(value, 60 - (4 * String(value).length - 1), 6, 1, muted);
	box(4, 15, 56, 1, "#24374a");
}
export function footer(s, c = muted) {
	box(4, 111, 56, 1, "#24374a");
	centered(s, 117, 1, c);
}
export function lamp(x, y, c) {
	box(x, y, 2, 2, c);
	box(x + 1, y, 1, 1, ice);
}
export function tile(x, y, w, h, c, shine) {
	box(x + 1, y, w - 2, h, c);
	box(x, y + 1, w, h - 2, c);
	box(x + 2, y + 1, w - 4, 1, shine);
}
export function trace(points, c, th = 1) {
	for (let i = 1; i < points.length; i++) line(...points[i - 1], ...points[i], c, th);
}
