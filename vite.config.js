import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ isSsrBuild }) => ({
	plugins: [react()],
	base: "/",
	resolve: {
		alias: {
			// The light player drops expression support, which our animations do not
			// use: 140KB smaller and no eval.
			"lottie-web": "lottie-web/build/player/lottie_light.js",
		},
	},
	// The prerender bundle (see scripts/postbuild.mjs) must not load
	// CommonJS packages through Node.
	ssr: { noExternal: true },
	build: {
		target: "es2017",
		assetsDir: "assets",
		copyPublicDir: !isSsrBuild,
		rollupOptions: {
			output: isSsrBuild
				? {}
				: {
						manualChunks: {
							// lottie-react is deliberately absent: listing it here would force it
							// into this eager chunk and undo Hero's lazy import.
							vendor: ["react", "react-dom", "react-dom/client", "aos", "react-bootstrap", "react-icons"],
						},
						assetFileNames: "assets/[name]-[hash][extname]",
						chunkFileNames: "assets/[name]-[hash].js",
						entryFileNames: "assets/[name]-[hash].js",
					},
		},
		chunkSizeWarningLimit: 600,
	},
}));
