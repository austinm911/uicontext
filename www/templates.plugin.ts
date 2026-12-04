// The registry pieces each app template is built from, for the landing page's Pieces list.
// `import.meta.glob("…/templates/*/template.ts", { query: "?pieces", import: "default", eager: true })`
// gives each template's catalog slugs: every piece a file in its folder, or the shared template
// folder, imports directly. A few bytes each; nothing of the template loads.
import { readFileSync, readdirSync } from "node:fs"
import { dirname, join, relative, resolve } from "node:path"
import type { Plugin } from "vite"
import { catalog } from "../scripts/catalog.ts"

const root = resolve(import.meta.dirname, "..")

/** Every catalog slug that installs a file, by the file's path from the repository root. */
const owners = new Map<string, Array<string>>()
for (const group of Object.values(catalog)) {
	for (const [slug, [, , ...sources]] of Object.entries(group)) {
		for (const source of sources) owners.set(source, [...(owners.get(source) ?? []), slug])
	}
}

const importsOf = (file: string) =>
	[...readFileSync(file, "utf8").matchAll(/(?:\bfrom|\bimport)\s*\(?\s*"(\.{1,2}\/[^"]+\.ts)"/gu)].map((match) => resolve(dirname(file), match[1]!))

/** The catalog slugs a template's own files and the shared template files import, in catalog order. */
export const piecesOf = (dir: string): { readonly pieces: ReadonlyArray<string>; readonly files: ReadonlyArray<string> } => {
	const templates = join(root, "src/templates")
	const inside = (file: string) => file.startsWith(join(templates, dir) + "/") || file.startsWith(join(templates, "shared") + "/")
	const seen = new Set<string>()
	const used = new Set<string>()
	const visit = (file: string) => {
		if (seen.has(file)) return
		seen.add(file)
		for (const imported of importsOf(file)) {
			if (inside(imported)) visit(imported)
			else used.add(relative(root, imported))
		}
	}
	const folder = join(templates, dir)
	for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) {
		if (entry.isFile() && entry.name.endsWith(".ts") && !(entry.parentPath === folder && entry.name === "template.ts")) visit(join(entry.parentPath, entry.name))
	}
	const slugs = new Set([...used].flatMap((file) => owners.get(file) ?? []))
	const order = Object.values(catalog).flatMap((group) => Object.keys(group))
	return { pieces: order.filter((slug) => slugs.has(slug)), files: [...seen] }
}

export const templatePieces = (): Plugin => ({
	name: "uicontext-template-pieces",
	load(id) {
		const [file, query] = id.split("?")
		if (query !== "pieces" || file === undefined || !file.endsWith("/template.ts")) return
		const { pieces, files } = piecesOf(file.split("/").at(-2) ?? "")
		for (const watched of files) this.addWatchFile(watched)
		return `export default ${JSON.stringify(pieces)}`
	},
})
