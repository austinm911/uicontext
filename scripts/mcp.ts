// Builds the MCP server two ways from one index:
//   bun scripts/mcp.ts package   packages/mcp/dist: the `uicontext-mcp` stdio command, one file, and its index
//   bun scripts/mcp.ts site      www/dist/_worker.js and _routes.json: the site's /mcp endpoint on Pages
import { mkdirSync, writeFileSync } from "node:fs"
import { mcpPath } from "../packages/mcp/src/worker.ts"
import { buildIndex } from "./mcp-index.ts"

// the part of Bun's bundler this script uses (the repository doesn't install Bun's types)
interface BuildOptions {
	readonly entrypoints: ReadonlyArray<string>
	readonly outdir: string
	readonly naming: string
	readonly target: "node" | "browser"
	readonly format: "esm"
	readonly minify: boolean
	readonly conditions?: ReadonlyArray<string>
}
declare const Bun: { build: (options: BuildOptions) => Promise<{ readonly success: boolean; readonly logs: ReadonlyArray<unknown> }> }

const dist = "packages/mcp/dist"

const bundle = async (options: BuildOptions) => {
	const result = await Bun.build(options)
	if (!result.success) {
		for (const log of result.logs) console.error(log)
		throw new Error(`Couldn't bundle ${options.entrypoints.join(", ")}.`)
	}
}

const writeIndex = () => {
	mkdirSync(dist, { recursive: true })
	const json = JSON.stringify(buildIndex())
	writeFileSync(`${dist}/index.json`, json)
	return json
}

const target = process.argv[2]
if (target === "package") {
	const json = writeIndex()
	// one file with no dependencies, so `npx uicontext-mcp` starts without installing anything
	await bundle({ entrypoints: ["packages/mcp/src/cli.ts"], outdir: dist, naming: "cli.js", target: "node", format: "esm", minify: true })
	console.log(`Wrote ${dist}/cli.js and index.json (${Math.round(json.length / 1024)} KB).`)
} else if (target === "site") {
	writeIndex()
	const entry = `${dist}/worker-entry.ts`
	writeFileSync(entry, [
		`import index from "./index.json" with { type: "json" }`,
		`import { makeWorker } from "../src/worker.ts"`,
		`import type { McpIndex } from "../src/types.ts"`,
		`export default makeWorker(index as McpIndex)`,
		"",
	].join("\n"))
	await bundle({
		entrypoints: [entry], outdir: "www/dist", naming: "_worker.js", target: "browser", format: "esm", minify: true,
		conditions: ["workerd", "worker", "browser"],
	})
	// the worker runs only for /mcp; Pages serves every other path as a static file
	writeFileSync("www/dist/_routes.json", `${JSON.stringify({ version: 1, include: [mcpPath, `${mcpPath}/`], exclude: [] })}\n`)
	console.log("Wrote www/dist/_worker.js and _routes.json.")
} else {
	throw new Error("Pass package or site.")
}
