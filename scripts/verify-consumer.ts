import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync } from "node:fs"
import { cp, lstat, mkdtemp, readFile, readdir, realpath, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path"
import { parseArgs } from "node:util"
import { fileURLToPath, pathToFileURL } from "node:url"
import { chromium, type Browser, type Page } from "playwright"
import { preview } from "vite"

const root = fileURLToPath(new URL("..", import.meta.url))
const fixtures = join(root, "verification/registry-consumer")
const { values } = parseArgs({ options: {
	case: { type: "string" },
	template: { type: "string" },
	items: { type: "string" },
	report: { type: "string" },
	keep: { type: "boolean" },
	"negative-control": { type: "boolean" },
} })
assert(Boolean(values.template) === Boolean(values.items), "Use --template and --items together.")
assert(!(values.case && values.template), "Choose a built-in case or provide a template.")
assert(!((values.template || values.case) && values["negative-control"]), "The negative control uses the standard form fixture.")

type Case = {
	name: string
	items: ReadonlyArray<string>
	template?: string
	platform?: ReadonlyArray<string>
	/** the app's package inside a workspace, where components.json lives: "apps/web" */
	cwd?: string
	/** let items replace the template's files (app-setup's vite.config.ts and base.css) */
	overwrite?: boolean
	/** record the installed items in uicontext.lock.json and check that every file matches */
	lock?: boolean
	/** the case's `after/` folder: files the app's author edits after the install, copied over it */
	after?: boolean
	/** copy this docs page's examples into src/ as the docs show them, so they compile against the install */
	examples?: string
}
type RegistryItem = { dependencies?: string[]; devDependencies?: string[]; registryDependencies?: string[]; files: Array<{ path: string; target: string }> }
type Manifest = { dependencies?: Record<string, string>; devDependencies?: Record<string, string> }
type Journey = { name: string; passed: true }
type Smoke = {
	/** runs before the first navigation: fake the app's server with page.route */
	setup?: (options: { page: Page; baseURL: string }) => Promise<void>
	run: (options: { page: Page; baseURL: string }) => Promise<{ journeys: Journey[] }>
}

const form: Case = { name: "form-controls", items: ["form-controls"] }
const webMcp = ["@w3c/webmcp-polyfill@0.2.0"]
const builtIn: ReadonlyArray<Case> = [
	form,
	{ name: "picker", items: ["picker"] },
	{ name: "editor", items: ["editor"] },
	{ name: "route-nav", items: ["route-nav"] },
	{ name: "tabs", items: ["tabs"] },
	{ name: "conversation-viewport", items: ["conversation-viewport"] },
	{ name: "composer", items: ["composer"] },
	{ name: "menu-dialog", items: ["detail", "dialog"] },
	{ name: "primitives-overlays", items: ["switch", "checkbox", "menu", "toast", "sheet"] },
	{ name: "agent-table", items: ["agent-tools", "agent-confirm", "table"], platform: webMcp },
	{ name: "contracts", items: ["editor", "table", "agent-tools", "agent-confirm"], platform: webMcp },
	{
		name: "app-bootstrap",
		items: ["app-setup", "app-bootstrap", "app-shell", "session"],
		cwd: "apps/web",
		overwrite: true,
		lock: true,
	},
	{ name: "issue-tracker-template", items: ["issue-tracker"], platform: webMcp },
	// a Vite and Tailwind app: the theme's classes follow UiContext's themes, and a utility beats a component
	{ name: "tailwind", items: ["app-setup", "tailwind-theme", "themes", "button-family", "badge", "switch"], overwrite: true, after: true },
	// one item, then its docs page's examples: the install brings what they import, through its dependencies
	{ name: "dialog-examples", items: ["dialog"], examples: "dialog" },
	{ name: "list-examples", items: ["list"], examples: "list" },
]
// App setup installs these at the app's root; everything else installs under src/ui/uicontext.
const appTargets = new Set(["~/vite.config.ts", "~/tsconfig.uicontext.json", "~/src/base.css", "~/scripts/uicontext-lock.ts"])
const cases: ReadonlyArray<Case> = values.template && values.items
	? [{ name: "custom", template: resolve(values.template), items: values.items.split(",") }]
	: values.case === undefined ? builtIn : builtIn.filter(({ name }) => name === values.case)
assert(cases.length > 0, `Unknown consumer case "${values.case}". Choose ${builtIn.map(({ name }) => name).join(", ")}.`)

const { NODE_PATH: _, ...env } = process.env
const bun = process.execPath
const artifactPath = (item: string) => {
	assert(/^[a-z][a-z\d-]*$/u.test(item), `Invalid registry item ${item}`)
	return join(localRegistry, `${item}.json`)
}
const examplesDir = join(root, "www/src/examples")
/** An example's text as the docs show it: imports point where the registry installs the source. */
const asShown = (source: string) => source
	.replaceAll('"../../../../src/', '"./ui/uicontext/components/')
	.replaceAll('"../../../../registry/app-setup/base.css"', '"./base.css"')
	.replaceAll('"../../../../registry/', '"./ui/uicontext/')
	.replaceAll('"../_shared/', '"./')

/** Copies a docs page's examples, and the sample data they import, into the app's src/. */
async function copyExamples(slug: string, src: string) {
	const folder = join(examplesDir, slug)
	const pending = (await readdir(folder)).filter((file) => file.endsWith(".ts") && !file.endsWith(".still.ts")).map((file) => join(folder, file))
	const copied = new Set<string>()
	for (const file of pending) {
		if (copied.has(file)) continue
		const source = await readFile(file, "utf8")
		// an example that names other items in `uses` needs more than this install
		if (/^\s*uses: "/mu.test(source) || /, uses: "/u.test(source)) continue
		copied.add(file)
		const target = join(src, basename(file))
		assert(!existsSync(target), `Two example files would land at ${target}`)
		await writeFile(target, asShown(source))
		for (const [, specifier] of source.matchAll(/from "(\.\.?\/[^"]+\.ts)"/gu)) {
			const imported = resolve(dirname(file), specifier!)
			if (inside(examplesDir, imported)) pending.push(imported)
		}
	}
	assert(copied.size > 0, `No examples for ${slug}`)
	return [...copied].map((file) => relative(examplesDir, file))
}
const json = async <A>(path: string): Promise<A> => JSON.parse(await readFile(path, "utf8")) as A
const command = (cwd: string, executable: string, args: ReadonlyArray<string>) => {
	const result = spawnSync(executable, args, {
		cwd, env, encoding: "utf8", timeout: 120_000, stdio: ["ignore", "pipe", "pipe"],
	})
	if (result.error) throw result.error
	return { status: result.status, output: result.stdout + result.stderr }
}
const run = (cwd: string, executable: string, args: ReadonlyArray<string>) => {
	const result = command(cwd, executable, args)
	assert(result.status === 0, `${basename(executable)} ${args.join(" ")} failed\n${result.output}`)
}
const inside = (dir: string, path: string) => {
	const child = relative(dir, path)
	return child !== ".." && !child.startsWith(`..${sep}`) && !isAbsolute(child)
}

async function verifyLinks(dir: string, path = dir) {
	for (const entry of await readdir(path, { withFileTypes: true })) {
		const file = join(path, entry.name)
		if (entry.isSymbolicLink()) assert(inside(dir, await realpath(file)), `${file} resolves outside the consumer`)
		if (entry.isDirectory()) await verifyLinks(dir, file)
	}
}

async function copyTemplate(source: string, target: string) {
	await cp(source, target, {
		recursive: true,
		filter: async (path) => {
			if ([".git", "node_modules", "dist"].includes(basename(path))) return false
			assert(!(await lstat(path)).isSymbolicLink(), `Template files must be local (${path})`)
			return true
		},
	})
}

async function install(app: string, path: string, overwrite = false) {
	const item = await json<RegistryItem>(path)
	run(app, join(root, "node_modules/.bin/shadcn"), ["add", "--yes", ...(overwrite ? ["--overwrite"] : []), "--cwd", app, path])
	const manifest = await json<Manifest>(join(app, "package.json"))
	for (const group of ["dependencies", "devDependencies"] as const) {
		for (const dependency of item[group] ?? []) {
			const at = dependency.indexOf("@", 1)
			assert(at > 0, `Unpinned registry dependency ${dependency}`)
			const name = dependency.slice(0, at)
			assert.equal(manifest[group]?.[name], dependency.slice(at + 1), `installed dependency ${name}`)
		}
	}
	for (const file of item.files) {
		assert(file.target.startsWith("~/src/ui/uicontext/") || appTargets.has(file.target), `Unexpected target ${file.target}`)
		assert(inside(app, await realpath(join(app, file.target.slice(2)))), `Installed outside consumer ${file.target}`)
	}
}

async function runBrowser(app: string, browser: Browser, blockStyles: boolean) {
	const server = await preview({ configFile: false, root: app, preview: { host: "127.0.0.1", port: 0 } })
	try {
		const address = server.httpServer.address()
		assert(address && typeof address !== "string", "Consumer preview did not bind a port.")
		const baseURL = `http://127.0.0.1:${address.port}`
		const page = await browser.newPage({ colorScheme: "light" })
		try {
			page.setDefaultTimeout(10_000)
			const errors: string[] = []
			page.on("pageerror", (error) => errors.push(error.message))
			page.on("console", (message) => {
				if (message.type() === "error") errors.push(message.text())
			})
			let intercepted = 0
			if (blockStyles) await page.route("**/*.css", (route) => {
				intercepted++
				return route.fulfill({ contentType: "text/css", body: "" })
			})
			const smoke = await import(pathToFileURL(join(app, "smoke.mjs")).href) as Smoke
			await smoke.setup?.({ page, baseURL })
			await page.goto(baseURL)
			if (blockStyles) {
				await assert.rejects(smoke.run({ page, baseURL }), /compiled FormControls styles/u)
				assert(intercepted > 0, "The negative control did not intercept a built stylesheet.")
				assert.deepEqual(errors, [])
				return { journeys: [{ name: "missing built stylesheet fails the authored-value assertion", passed: true }] }
			}
			const result = await smoke.run({ page, baseURL })
			assert.deepEqual(errors, [], "Browser errors")
			assert(result.journeys.length > 0 && result.journeys.every((j) => j.name && j.passed === true))
			return result
		} finally {
			await page.close()
		}
	} finally {
		await server.close()
	}
}

async function verifyConsumer(test: Case, browser: Browser, mode: "regular" | "broken-closure" | "blocked-css") {
	const app = await realpath(await mkdtemp(join(tmpdir(), "uicontext-consumer-")))
	try {
		if (test.template) await copyTemplate(test.template, app)
		else {
			await copyTemplate(join(fixtures, "common"), app)
			await copyTemplate(join(fixtures, "cases", test.name), app)
			await rm(join(app, "after"), { recursive: true, force: true })
		}
		const manifest = await json<Manifest>(join(app, "package.json"))
		for (const name of ["effect", "@stylexjs/stylex"]) {
			assert(!manifest.dependencies?.[name] && !manifest.devDependencies?.[name], `Template preinstalls ${name}`)
		}
		run(app, bun, ["install"])
		// the app's package: the fixture itself, or one package of a workspace
		const pkg = join(app, test.cwd ?? "")
		if (test.platform) run(pkg, bun, ["add", "--dev", ...test.platform])
		for (const name of test.items) {
			let path = artifactPath(name)
			if (mode === "broken-closure") {
				const item = await json<RegistryItem>(path)
				item.files = item.files.filter((file) => file.path !== "src/Sx.ts")
				path = join(app, "broken-form-controls.json")
				await writeFile(path, JSON.stringify(item))
			}
			await install(pkg, path, test.overwrite)
		}
		if (test.after) await copyTemplate(join(fixtures, "cases", test.name, "after"), pkg)
		const examples = test.examples === undefined ? [] : await copyExamples(test.examples, join(pkg, "src"))
		await verifyLinks(app)
		// a workspace package may have its own bins (isolated installs) or share the root's
		const bin = (name: string) => [pkg, app].map((dir) => join(dir, "node_modules/.bin", name)).find((path) => existsSync(path)) ?? join(app, "node_modules/.bin", name)
		const tsc = bin("tsc")
		const setupSteps = ["fresh app", "built registry local JSON install", "installed targets and dependency pins"]
		if (test.cwd) setupSteps.push("workspace package install")
		if (examples.length > 0) setupSteps.push(`docs examples: ${examples.join(", ")}`)
		if (test.lock) {
			const lockScript = join(pkg, "scripts/uicontext-lock.ts")
			run(pkg, bun, [lockScript, "record", "local", ...test.items, "--registry", join(root, "registry.json")])
			const lock = await json<{ items: Record<string, { ref: string; files: Record<string, string> }> }>(join(pkg, "uicontext.lock.json"))
			// the named items and the items they depend on
			assert(test.items.every((name) => Object.hasOwn(lock.items, name)), Object.keys(lock.items).join(", "))
			assert(Object.values(lock.items).every((item) => item.ref === "local" && Object.keys(item.files).length > 0))
			const status = command(pkg, bun, [lockScript, "status"])
			assert(status.status === 0 && /as it was installed/u.test(status.output), status.output)
			setupSteps.push("lock records every installed file")
		}
		if (mode === "broken-closure") {
			const checked = command(app, tsc, ["--noEmit"])
			assert(checked.status !== 0 && /Cannot find module '\.\/Sx\.ts'/u.test(checked.output), checked.output)
			return { items: test.items, setupSteps, journeys: [{ name: "missing source closure fails typecheck", passed: true }] }
		}
		run(pkg, tsc, ["--noEmit"])
		const files = command(pkg, tsc, ["--listFilesOnly"])
		assert(files.status === 0, files.output)
		for (const path of files.output.trim().split("\n")) {
			assert(inside(app, await realpath(resolve(pkg, path))), `TypeScript resolved outside the consumer (${path})`)
		}
		run(pkg, bin("vite"), ["build"])
		return { ...await runBrowser(pkg, browser, mode === "blocked-css"), items: test.items, setupSteps: [...setupSteps, "strict typecheck", "production build"] }
	} finally {
		if (values.keep) console.log(`Kept consumer at ${app}`)
		else await rm(app, { recursive: true, force: true })
	}
}

run(root, bun, ["run", "registry:build"])
// The built items name their dependencies the way the CLI installs them from GitHub. Point those at
// this build, so every case installs this branch's items.
const localRegistry = await realpath(await mkdtemp(join(tmpdir(), "uicontext-registry-")))
for (const file of await readdir(join(root, "www/public/r"))) {
	if (!file.endsWith(".json")) continue
	const item = await json<RegistryItem>(join(root, "www/public/r", file))
	item.registryDependencies &&= item.registryDependencies.map((address) => join(localRegistry, `${address.slice(address.lastIndexOf("/") + 1)}.json`))
	await writeFile(join(localRegistry, file), JSON.stringify(item))
}
const chrome = env["CHROME_PATH"]
const browser = await chromium.launch(chrome ? { executablePath: chrome } : {})
const results = []
try {
	if (values["negative-control"]) {
		for (const mode of ["broken-closure", "blocked-css"] as const) {
			results.push(await verifyConsumer(form, browser, mode))
			console.log(`Detected ${mode}`)
		}
	} else {
		for (const test of cases) {
			results.push(await verifyConsumer(test, browser, "regular"))
			console.log(`Verified ${test.name} (${test.items.join(", ")})`)
		}
	}
} finally {
	await browser.close()
	await rm(localRegistry, { recursive: true, force: true })
}
if (values.report) await writeFile(resolve(values.report), `${JSON.stringify({ passed: true, cases: results }, null, 2)}\n`)
