// Loaded on demand, because the Lottie player is larger than the rest of the site.
import lottie from "lottie-web/build/player/lottie_light.min.js";
import cycling from "../assets/hobbies/cycling.json";
import golf from "../assets/hobbies/golf.json";
import watch from "../assets/hobbies/watch.json";

// The part of each file to show, so that all three look about the same size.
const FILES = {
	cycling: [cycling, "89 149 320 200"],
	golf: [golf, "110 163 320 200"],
	watch: [watch, "-2 90 512 320"],
};

export function load(id, container) {
	const [animationData, viewBoxSize] = FILES[id];
	const player = lottie.loadAnimation({
		container,
		animationData,
		renderer: "svg",
		loop: false,
		autoplay: false,
		rendererSettings: { viewBoxSize },
	});
	return {
		show: (seconds) => player.goToAndStop((seconds * player.frameRate) % player.totalFrames, true),
		destroy: () => player.destroy(),
	};
}
