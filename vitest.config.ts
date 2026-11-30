import stylex from "@stylexjs/unplugin"
import { defineConfig } from "vitest/config"

// Components call stylex.create and defineVars, which must be compiled: run the same StyleX plugin
// the apps build with.
export default defineConfig({
	plugins: [stylex.vite({ devMode: "full", useCSSLayers: true })],
	test: { include: ["test/**/*.test.ts"] },
})
