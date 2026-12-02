import stylex from "@stylexjs/unplugin"
import { defineConfig } from "vite"

// StyleX compiles every `stylex.create`, in the app and in the UiContext source under src/ui, to
// atomic CSS at build time. `useCSSLayers` puts those rules in layers above the reset in base.css,
// and empty lightningcss targets keep `light-dark()` as written, so tokens follow the nearest
// `color-scheme`.
export default defineConfig({
	// Serve optimized modules while Vite is still discovering the rest of the app graph.
	optimizeDeps: { holdUntilCrawlEnd: false },
	plugins: [stylex.vite({ devMode: "full", useCSSLayers: true, lightningcssOptions: { targets: {} } })],
})
