import { plugin as prerender } from "@effect/ui/html/HtmlServerVite"
import stylex from "@stylexjs/unplugin"
import { defineConfig, type Plugin } from "vite"
import { exampleMeta } from "./examples.plugin.ts"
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
		exampleMeta(),
	],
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
