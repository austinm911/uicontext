// Loads the built site in the system WebKit, the engine Safari ships with, and fails on what a Safari
// reader would see broken: a page error or unhandled rejection, a live app drawn far larger than its
// window or not at all, or the page's heading off the screen. macOS only; needs no installed packages.
//
//   bun scripts/safari/verify.ts                 the built site in www/dist
//   bun scripts/safari/verify.ts path/to/dist    another build
//   SAFARI_SHOTS=dir bun scripts/safari/verify.ts   also save a screenshot of each page
import { execFileSync, spawn } from "node:child_process"
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync } from "node:fs"
import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import { extname, join, resolve } from "node:path"

const here = import.meta.dirname
const dist = resolve(process.argv[2] ?? join(here, "../../www/dist"))
const shots = process.env["SAFARI_SHOTS"]
if (!existsSync(join(dist, "index.html"))) throw new Error(`No built site at ${dist}. Run \`bun run build\` first.`)

// ---- the site, served as the host serves it: `/blocks` from blocks.html --------------------------

const fileFor = (path: string) => {
	const clean = decodeURIComponent(path).replace(/\/+$/, "")
	for (const candidate of [clean, `${clean}.html`, `${clean}/index.html`]) {
		const file = join(dist, candidate)
		if (file.startsWith(dist) && existsSync(file) && statSync(file).isFile()) return file
	}
	return undefined
}
const types: Readonly<Record<string, string>> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".png": "image/png", ".txt": "text/plain", ".md": "text/markdown" }
const server = createServer((request, response) => {
	const file = fileFor(new URL(request.url ?? "/", "http://localhost").pathname)
	const sent = file ?? join(dist, "404.html")
	response.writeHead(file === undefined ? 404 : 200, { "content-type": types[extname(sent)] ?? "application/octet-stream" })
	createReadStream(sent).pipe(response)
})
await new Promise<void>((done) => server.listen(0, "127.0.0.1", done))
const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`

// ---- the probe --------------------------------------------------------------------------------

const probe = join(tmpdir(), "uicontext-safari-probe")
execFileSync("swiftc", ["-O", join(here, "probe.swift"), "-o", probe], { stdio: "inherit" })
const inspect = join(here, "inspect.js")

interface Box { readonly x: number; readonly y: number; readonly width: number; readonly height: number }
interface Report {
	readonly safari: string | null
	readonly errors: ReadonlyArray<string>
	readonly scriptError: string | null
	readonly result: {
		readonly hydrated: boolean
		readonly viewport: { readonly width: number; readonly height: number }
		readonly scrollWidth: number
		readonly scheme: string
		readonly islands: ReadonlyArray<{ readonly name: string; readonly window: Box; readonly app: Box; readonly textInWindow: number }>
		readonly anchors: ReadonlyArray<Box & { readonly text: string }>
	} | null
}

interface Visit { readonly path: string; readonly width: number; readonly height: number; readonly dark: boolean }

const run = (visit: Visit, name: string) =>
	new Promise<Report>((done, fail) => {
		const args = [`${origin}${visit.path}`, "--width", String(visit.width), "--height", String(visit.height), "--script", inspect]
		if (visit.dark) args.push("--dark")
		if (shots !== undefined) args.push("--screenshot", join(shots, `${name}.png`))
		const child = spawn(probe, args)
		let out = ""
		let err = ""
		child.stdout.on("data", (chunk: Buffer) => (out += chunk.toString()))
		child.stderr.on("data", (chunk: Buffer) => (err += chunk.toString()))
		child.on("close", (code) => {
			if (code !== 0) return fail(new Error(err.trim() || `the probe exited with ${code}`))
			try {
				done(JSON.parse(out) as Report)
			} catch {
				fail(new Error(`the probe printed something other than JSON: ${out.slice(0, 300)}`))
			}
		})
	})

/** What a Safari reader would see broken on one page. */
const problems = (report: Report): Array<string> => {
	// WebKit reports a ResizeObserver that settles over two frames as an error; it is harmless
	const found = report.errors.filter((error) => !error.includes("ResizeObserver loop"))
	if (report.scriptError !== null) found.push(`the inspection failed: ${report.scriptError}`)
	const result = report.result
	if (result === null) return found
	if (!result.hydrated) found.push("an app never came to life (it stayed inert or kept showing its loading state)")
	if (result.scrollWidth > result.viewport.width + 1) found.push(`the page scrolls sideways: ${result.scrollWidth}px wide in a ${result.viewport.width}px window`)
	for (const { name, window, app, textInWindow } of result.islands) {
		const drawn = `${app.width}x${app.height} in a ${window.width}x${window.height} window`
		if (window.width === 0 || window.height === 0 || app.width === 0 || app.height === 0) found.push(`${name} has no size: ${drawn}`)
		else if (app.width > window.width * 1.5 || app.height > window.height * 1.5) found.push(`${name} is drawn far larger than its window: ${drawn}`)
		else if (textInWindow === 0) found.push(`${name} shows no text in its window: ${drawn}`)
	}
	const { width, height } = result.viewport
	for (const anchor of result.anchors) {
		if (anchor.width === 0 || anchor.height === 0 || anchor.x < -1 || anchor.x + anchor.width > width + 1 || anchor.y < -1 || anchor.y + anchor.height > height + 1) {
			found.push(`"${anchor.text}" isn't on the first screen: ${anchor.width}x${anchor.height} at ${anchor.x},${anchor.y} in ${width}x${height}`)
		}
	}
	return found
}

// ---- the pages ---------------------------------------------------------------------------------

// the hero's tabs name the flagship apps, in the order the page shows them
const flagships = [...readFileSync(join(dist, "index.html"), "utf8").matchAll(/id="app-tab-([\w-]+)"/g)].map(([, slug]) => slug!)
if (flagships.length === 0) throw new Error("The home page names no flagship apps (no app-tab-* ids).")

const desktop = { width: 1440, height: 900 }
const phone = { width: 390, height: 844 }
const visits: Array<[string, Visit]> = [
	["home-1440-light", { path: "/", ...desktop, dark: false }],
	["home-1440-dark", { path: "/", ...desktop, dark: true }],
	["home-390-light", { path: "/", ...phone, dark: false }],
	["home-390-dark", { path: "/", ...phone, dark: true }],
	["component-composer", { path: "/docs/components/composer", ...desktop, dark: false }],
	["block-accept-invite", { path: "/blocks/accept-invite/preview", ...desktop, dark: false }],
	...flagships.map((slug): [string, Visit] => [`app-${slug}`, { path: `/blocks/${slug}/preview`, ...desktop, dark: false }]),
]

if (shots !== undefined) mkdirSync(shots, { recursive: true })
const failures: Array<string> = []
let safari: string | null = null
// a few at a time: each probe is its own WebKit process
const queue = [...visits]
const worker = async () => {
	for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
		const [name, visit] = next
		const label = `${name} (${visit.path} at ${visit.width}px${visit.dark ? ", dark" : ""})`
		try {
			const report = await run(visit, name)
			safari ??= report.safari
			const found = problems(report)
			console.log(`${found.length === 0 ? "ok  " : "FAIL"} ${label}`)
			for (const problem of found) {
				console.log(`     ${problem}`)
				failures.push(`${label}: ${problem}`)
			}
		} catch (error) {
			console.log(`FAIL ${label}\n     ${(error as Error).message}`)
			failures.push(`${label}: ${(error as Error).message}`)
		}
	}
}
await Promise.all(Array.from({ length: 4 }, worker))
server.close()

console.log(`\nSafari ${safari ?? "(version unknown)"}: ${visits.length} pages, ${failures.length} problems.`)
if (failures.length > 0) {
	for (const failure of failures) console.log(`::error::${failure}`)
	process.exit(1)
}
