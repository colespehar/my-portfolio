import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ isSsrBuild }) => ({
	plugins: [react()],
	base: "/",
	build: {
		target: "es2017",
		copyPublicDir: !isSsrBuild,
	},
}));
