import stylex from "@stylexjs/unplugin"
import { defineConfig } from "vitest/config"
import { exampleMeta } from "./www/examples.plugin.ts"
import { templatePieces } from "./www/templates.plugin.ts"

// Components call stylex.create and defineVars, which must be compiled: run the same StyleX plugin
// the apps build with.
export default defineConfig({
	plugins: [stylex.vite({ devMode: "full", useCSSLayers: true }), exampleMeta(), templatePieces()],
	// the docs read the generated Tailwind theme as text (?raw), which needs CSS left on for it
	test: { include: ["test/**/*.test.ts"], css: { include: [/tailwind-theme\.css/u] } },
})
