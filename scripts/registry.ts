import { readFileSync, writeFileSync } from "node:fs"
import { buildItems, missingImports } from "./registry-items.ts"

const items = buildItems()
// every item's files, and every example on its docs page, compile from what installing it brings
const missing = missingImports(items)
if (missing.length > 0) throw new Error(`An install leaves out what its code imports:\n${missing.join("\n")}`)
const manifest = JSON.stringify({
	$schema: "https://ui.shadcn.com/schema/registry.json",
	name: "uicontext",
	homepage: "https://uicontext.com",
	items,
}, null, 2) + "\n"
if (process.argv.includes("--check")) {
	if (readFileSync("registry.json", "utf8") !== manifest) {
		throw new Error("registry.json is out of date. Run bun run registry:generate.")
	}
} else {
	writeFileSync("registry.json", manifest)
}
