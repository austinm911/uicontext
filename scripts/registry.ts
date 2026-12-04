import { parse } from "@babel/parser"
import { traverseFast } from "@babel/types"
import { readFileSync, readdirSync, writeFileSync } from "node:fs"
import { posix } from "node:path"
import { blocks } from "./blocks.ts"
import { hostFolders, hostTitles, multiHost } from "./hosts.ts"
import { catalog, renamed } from "./catalog.ts"
import { starters } from "./starters.ts"
import packageJson from "../package.json" with { type: "json" }

const runtimeVersions: Readonly<Record<string, string>> = packageJson.dependencies
const developmentVersions: Readonly<Record<string, string>> = packageJson.devDependencies
const modules = new Map<string, { readonly local: readonly string[]; readonly packages: readonly string[] }>()

const getImports = (file: string) => {
	const cached = modules.get(file)
	if (cached) return cached
	// configuration and stylesheets import nothing the registry needs to follow
	if (!/\.[cm]?ts$/u.test(file)) return { local: [], packages: [] }
	const source = readFileSync(file, "utf8")
	const ast = parse(source, {
		sourceType: "module",
		sourceFilename: file,
		plugins: ["typescript"],
		createImportExpressions: true,
	})
	const specifiers = new Set<string>()
	traverseFast(ast.program, (node) => {
		if (node.type === "ImportDeclaration" || node.type === "ExportAllDeclaration" || node.type === "ExportNamedDeclaration") {
			if (node.source) specifiers.add(node.source.value)
		}
		if (node.type === "TSImportType") specifiers.add(node.argument.value)
		if (node.type === "ImportExpression") {
			if (node.source.type !== "StringLiteral") throw new Error(`Use a literal module specifier for dynamic imports in ${file}.`)
			specifiers.add(node.source.value)
		}
	})
	for (const reference of source.matchAll(/^\s*\/\/\/\s*<reference\s+types="([^"]+)"/gmu)) {
		if (reference[1]) specifiers.add(reference[1])
	}
	const imports = {
		local: [...specifiers].filter((name) => name.startsWith(".")).map((name) => posix.join(posix.dirname(file), name)),
		packages: [...specifiers].filter((name) => !name.startsWith(".") && !name.startsWith("node:")).map((name) =>
			name.split("/").slice(0, name.startsWith("@") ? 2 : 1).join("/"),
		),
	}
	modules.set(file, imports)
	return imports
}

const publishedRoot = "~/src/ui/uicontext"
// App setup files go where the app's tools look for them. Every other file installs under
// publishedRoot. `~/` is the directory that holds the app's components.json (the --cwd package in a
// monorepo), so these paths don't depend on its aliases.
const appTargets: Readonly<Record<string, string>> = {
	"registry/app-setup/vite.config.ts": "~/vite.config.ts",
	"registry/app-setup/tsconfig.uicontext.json": "~/tsconfig.uicontext.json",
	"registry/app-setup/base.css": "~/src/base.css",
	"registry/app-setup/uicontext-lock.ts": "~/scripts/uicontext-lock.ts",
}
const targetFor = (file: string) =>
	appTargets[file] ??
	`${publishedRoot}/${file.startsWith("src/") ? `components/${file.slice(4)}` : file.replace(/^registry\//u, "")}`

const makeItem = (name: string, title: string, description: string, roots: readonly string[], type = "registry:item") => {
	const paths = new Set<string>()
	const packages = new Set<string>()
	const collect = (path: string) => {
		if (paths.has(path)) return
		if (!/^(src|registry)\//u.test(path)) throw new Error(`Registry item ${name} imports ${path} from outside the source tree.`)
		paths.add(path)
		const imports = getImports(path)
		imports.local.forEach(collect)
		imports.packages.forEach((dependency) => packages.add(dependency))
	}
	roots.forEach(collect)
	if (packages.has("@effect/ui-kit")) packages.add("@effect/ui")
	if (packages.has("@effect/ui")) packages.add("effect")
	paths.add("LICENSE")
	const files = [...paths].sort().map((path) => ({ path, type: "registry:file", target: targetFor(path) }))
	if (new Set(files.map(({ target }) => target.toLowerCase())).size !== files.length) {
		throw new Error(`Registry item ${name} has overlapping install paths.`)
	}
	const dependencies: string[] = []
	const devDependencies: string[] = []
	for (const dependency of [...packages].sort()) {
		const runtime = runtimeVersions[dependency]
		const development = developmentVersions[dependency]
		if (runtime) dependencies.push(`${dependency}@${runtime}`)
		else if (development) devDependencies.push(`${dependency}@${development}`)
		else throw new Error(`Registry item ${name} uses unlisted package ${dependency}.`)
	}
	return {
		name,
		type,
		title,
		description,
		...(dependencies.length ? { dependencies } : {}),
		...(devDependencies.length ? { devDependencies } : {}),
		files,
	}
}

const sourceFilesIn = (root: string) => readdirSync(root, { recursive: true, withFileTypes: true })
	.filter((file) => file.isFile() && file.name.endsWith(".ts"))
	.map((file) => posix.join(file.parentPath, file.name))
	.sort()
const sourceFiles = sourceFilesIn("src")
	.filter((path) => !path.startsWith("src/blocks/") && !path.startsWith("src/templates/") && !hostFolders.some((folder) => path.startsWith(folder)))
	.sort()
const items = Object.values(catalog).flatMap((group) =>
	Object.entries(group).map(([name, [title, description, ...roots]]) => makeItem(name, title, description, roots)),
)
// An old install name installs what its new name does, so links and scripts written before a rename work.
for (const [old, now] of Object.entries(renamed)) {
	const entry = Object.values(catalog).flatMap((group) => Object.entries(group)).find(([name]) => name === now)?.[1]
	if (entry === undefined) throw new Error(`renamed.${old} points at ${now}, which isn't in the catalog.`)
	const [title, description, ...roots] = entry
	items.push(makeItem(old, title, `${description} Renamed to ${now}.`, roots))
}
// The domain's schemas (actors, records, messages, run status, outcomes, permissions, time). Every
// item that imports one installs the file with it; this item installs them all on their own.
const domainFiles = sourceFiles.filter((path) => path.startsWith("src/domain/"))
items.push(makeItem("domain", "Domain", "The shared schemas every piece speaks: actors, records, messages, run status, outcomes, permissions and time.", domainFiles))
items.push(makeItem("all","Full UI Kit", "Every UiContext component, theme, and helper.", ["registry/button.ts", ...sourceFiles]))
// A piece that runs beyond the browser installs its core alone, or with one host's view (scripts/hosts.ts).
for (const [name, { title, core, views }] of Object.entries(multiHost)) {
	items.push(makeItem(`${name}-core`, `${title} core`, `The ${title.toLowerCase()}'s Model, messages and update, with no host: write a view for any host.`, [core]))
	for (const [host, files] of Object.entries(views)) {
		const where = hostTitles[host as keyof typeof hostTitles]
		items.push(makeItem(`${name}-${host}`, `${title} for the ${where}`, `The ${title.toLowerCase()} on the ${where} host: its core and a ${where} view.`, [core, ...files]))
	}
}
items.push(...Object.entries(blocks).map(([name, { title, description, source }]) =>
	makeItem(name, title, description, [source], "registry:block"),
))
// A template installs every file in its folder (pages, services, the browser entry), and what they
// import, but not template.ts, which registers it with this site.
const templateFiles = (dir: string) => sourceFilesIn(`src/templates/${dir}`).filter((path) => path !== `src/templates/${dir}/template.ts`)
items.push(...Object.entries(starters).map(([name, { title, description, dir }]) =>
	makeItem(name, title, description, [...templateFiles(dir), "src/themes.stylex.ts"], "registry:block"),
))
const names = items.map((item) => item.name)
if (new Set(names).size !== names.length) throw new Error("Registry item names must be unique.")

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
