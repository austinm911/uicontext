import { spawn } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { plugin as prerender } from "@effect/ui/html/HtmlServerVite"
import stylex from "@stylexjs/unplugin"
import { defineConfig, type Plugin } from "vite"
import { exampleMeta } from "./examples.plugin.ts"
import { templatePieces } from "./templates.plugin.ts"
import { llmsTxt, robotsTxt, sitemapXml } from "./src/pages.ts"

/** Emits robots.txt and sitemap.xml next to the client build. */
const crawlerFiles = (): Plugin => ({
	name: "uicontext-crawler-files",
	applyToEnvironment: (environment) => environment.name === "client",
	generateBundle() {
		this.emitFile({ type: "asset", fileName: "robots.txt", source: robotsTxt() })
		this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemapXml() })
		this.emitFile({ type: "asset", fileName: "llms.txt", source: llmsTxt() })
	},
})

/** Rewrites the API reference when a component's source changes, so the docs follow the code. */
const apiReference = (): Plugin => ({
	name: "uicontext-api-reference",
	apply: "serve",
	configureServer(server) {
		let timer: ReturnType<typeof setTimeout> | undefined
		const regenerate = (file: string) => {
			if (!/\/(src|scripts)\/.*\.ts$/u.test(file) || file.includes("/generated/")) return
			clearTimeout(timer)
			timer = setTimeout(() => { spawn("bun", ["scripts/api-reference.ts"], { cwd: new URL("..", import.meta.url).pathname, stdio: "ignore" }) }, 300)
		}
		server.watcher.on("change", regenerate)
		server.watcher.on("add", regenerate)
	},
})

/** CI's site build must carry CI's measurements of every piece: none or a few would publish too little. */
const requireQuality = (): Plugin => ({
	name: "uicontext-require-quality",
	apply: "build",
	buildStart() {
		if (process.env["QUALITY_REQUIRED"] === undefined) return
		const file = new URL("./src/generated/quality.json", import.meta.url)
		if (!existsSync(file) || JSON.parse(readFileSync(file, "utf8")).complete !== true) {
			throw new Error("www/src/generated/quality.json is missing or partial. Run bun run quality first.")
		}
	},
})

export default defineConfig({
	plugins: [
		stylex.vite({
			devMode: "full",
			useCSSLayers: true,
			// Preserve light-dark() in tokens so they resolve in the element's color scheme.
			lightningcssOptions: { targets: {} },
		}),
		prerender({ entry: "/src/entry.server.ts" }),
		crawlerFiles(),
		exampleMeta(), templatePieces(),
		apiReference(),
		requireQuality(),
	],
	// Scan every page and example up front. Otherwise the dev server finds a preview's dependencies
	// only when it first opens, re-bundles them, and the previews loading at that moment fail.
	optimizeDeps: { entries: ["index.html", "src/**/*.ts", "../src/**/*.ts"] },
	build: {
		rolldownOptions: {
			output: {
				// an example's chunk names its item and file: example-button-sizes-<hash>.js
				chunkFileNames: (chunk) => {
					const example = /\/examples\/([\w-]+)\/([\w-]+)\.ts(\?raw)?$/u.exec(chunk.facadeModuleId ?? "")
					return example === null
						? "assets/[name]-[hash].js"
						: `assets/${example[3] === undefined ? "example" : "source"}-${example[1]}-${example[2]}-[hash].js`
				},
			},
		},
	},
})
