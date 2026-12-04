import stylex from "@stylexjs/unplugin"
import { configDefaults, defineConfig } from "vitest/config"
import { exampleMeta } from "./www/examples.plugin.ts"
import { templatePieces } from "./www/templates.plugin.ts"

// Components call stylex.create and defineVars, which must be compiled: run the same StyleX plugin
// the apps build with.
export default defineConfig({
	plugins: [stylex.vite({ devMode: "full", useCSSLayers: true }), exampleMeta(), templatePieces()],
	// the terminal and native views run under vitest.hosts.config.ts
	test: { include: ["test/**/*.test.ts"], exclude: [...configDefaults.exclude, "test/hosts/**"] },
})
