import stylex from "@stylexjs/unplugin"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "vite"

// The app's config after the install, as the Installation guide's "Using Tailwind" section writes
// it: StyleX's layers sit between Tailwind's base and its utilities, so a utility beats a component.
export default defineConfig({
	optimizeDeps: { holdUntilCrawlEnd: false },
	plugins: [
		stylex.vite({
			devMode: "full",
			useCSSLayers: { before: ["theme", "base"], prefix: "uicontext", after: ["components", "utilities"] },
			lightningcssOptions: { targets: {} },
		}),
		tailwindcss(),
	],
})
