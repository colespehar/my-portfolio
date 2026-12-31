import { drawCanadiens } from "./canadiens.js";
import { drawToronto, SCENES } from "./toronto.js";

const SCENE_FRAMES = 30;

/** Screens drawn as they play, 64 x 128 at 10 frames a second. */
export const LIVE = {
	toronto: (context, n) => {
		const scene = SCENES[Math.floor(n / SCENE_FRAMES) % SCENES.length];
		drawToronto(context, 64, 128, n / 10, scene);
	},
	canadiens: (context, n) => drawCanadiens(context, n % 80),
};
