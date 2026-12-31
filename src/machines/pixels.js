export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const mod = (n, m) => ((n % m) + m) % m;
export const smooth = (t) => {
	t = clamp(t);
	return t * t * (3 - 2 * t);
};

// Letters 3 lights wide and 5 tall. Each digit is one row, read as binary.
const CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.-/+";
const GLYPHS =
	"75755 65656 74447 65556 74647 74644 74557 55755 72227 11157 55655 44447 57755 57775 75557 75744 75573 75655 74217 72222 55557 55552 55775 55255 55222 71247 75557 26227 71747 71717 55711 74717 74757 71111 75757 75717 02020 00002 00700 11244 02720".split(
		" ",
	);
export const glyph = (char) => GLYPHS[CHARACTERS.indexOf(char)] || "00000";
