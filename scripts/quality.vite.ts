import stylex from "@stylexjs/unplugin"
import { defineConfig } from "vite"

// Builds one piece the way an app built from App Setup does: StyleX's compiler, lightningcss and
// Vite's minifier. scripts/quality.ts writes the entry, runs this once per piece and weighs the output.
// The packages every piece shares (effect, Effect UI, StyleX's runtime) stay out of the count.
const entry = process.env["QUALITY_ENTRY"]
const outDir = process.env["QUALITY_OUT"]
if (entry === undefined || outDir === undefined) throw new Error("Run this through scripts/quality.ts.")

export default defineConfig({
	logLevel: "error",
	plugins: [stylex.vite({ devMode: "full", useCSSLayers: true, lightningcssOptions: { targets: {} } })],
	build: {
		outDir,
		emptyOutDir: true,
		minify: true,
		cssMinify: true,
		lib: { entry, formats: ["es"], fileName: "piece", cssFileName: "piece" },
		rolldownOptions: {
			external: (id) => /^(effect|@effect\/[^/]+|@stylexjs\/stylex)(\/|$)/u.test(id),
			// an app build minifies fully; a library build would keep whitespace and names
			output: { minify: true },
		},
	},
})
