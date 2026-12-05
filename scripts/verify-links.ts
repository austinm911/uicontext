// Every link in the built site leads somewhere: each `href` to a path of this site, in every
// prerendered page (the demos and the embedded apps included), is a file of the build or a rewrite
// in _redirects to one. A link into a template's full preview must also name a screen of that
// template, not its not-found page.
//
//   bun run build && bun run test:links
import assert from "node:assert/strict"
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import type { Route } from "effect/ui"
import { Option } from "effect"
import { starters } from "./starters.ts"

const dist = fileURLToPath(new URL("../www/dist", import.meta.url))
assert(existsSync(dist), "Build the site first: bun run build.")

/** Whether the host serves `path` from a file: `/x` from x.html, x/index.html or x itself. */
const served = (path: string) => {
	const file = join(dist, decodeURIComponent(path))
	return [`${file}.html`, join(file, "index.html"), file].some((candidate) => existsSync(candidate) && statSync(candidate).isFile())
}

// the host reads _redirects top down: the first rule that matches wins
const rules = readFileSync(join(dist, "_redirects"), "utf8").split("\n").filter((line) => line.trim() !== "").map((line) => {
	const [from = "", to = ""] = line.trim().split(/\s+/u)
	const pattern = new RegExp(`^${from.replace(/[.+?^${}()|[\]\\]/gu, "\\$&").replace(/\/\*$/u, "/(?<splat>.*)").replace(/:(\w+)/gu, "(?<$1>[^/]+)")}$`, "u")
	return { pattern, to }
})

const rewrite = (path: string): string => {
	for (const { pattern, to } of rules) {
		const match = pattern.exec(path)
		if (match !== null) return to.replace(/:(\w+)/gu, (_, name: string) => match.groups?.[name] ?? "")
	}
	return path
}

// each template's routes, under its full preview as the site prints them. A few routes files import
// pieces with styles, which only the StyleX compiler can run; here they need no styles.
const identity = (value: unknown) => value
const anything: unknown = new Proxy(() => ":any", { get: () => anything })
const stylexStub = {
	...Object.fromEntries(["create", "createTheme", "defineVars", "defineConsts", "keyframes", "positionTry", "viewTransitionClass", "firstThatWorks", "props", "attrs", "defineMarker"].map((name) => [name, identity])),
	when: anything, types: anything, env: anything,
}
;(globalThis as unknown as { readonly Bun: { plugin: (plugin: unknown) => void } }).Bun.plugin({
	name: "stylex-stand-ins",
	setup: (build: { module: (name: string, load: () => unknown) => void }) => {
		build.module("@stylexjs/stylex", () => ({ loader: "object", exports: { ...stylexStub, default: stylexStub } }))
	},
})
const routesOf = new Map<string, Route.AnyUnion>()
for (const [slug, { dir }] of Object.entries(starters)) {
	const module = await import(`../src/templates/${dir}/routes.ts`) as Readonly<Record<string, unknown>>
	const routes = Object.values(module).find((value): value is Route.AnyUnion =>
		value !== null && typeof (value as Partial<Route.AnyUnion>).setBase === "function" && typeof (value as Partial<Route.AnyUnion>).parse === "function")
	assert(routes !== undefined, `src/templates/${dir}/routes.ts exports no Route.union.`)
	routes.setBase(`/blocks/${slug}/preview`)
	routesOf.set(slug, routes)
}

/** Why `path` is a dead link, or undefined when it leads somewhere. */
const deadBecause = (path: string): string | undefined => {
	const target = rewrite(path)
	if (!served(target)) return "no page"
	const screen = /^\/blocks\/([^/]+)\/preview\/./u.exec(path)
	const routes = screen === null || served(path) ? undefined : routesOf.get(screen[1]!)
	if (routes !== undefined) {
		const route = routes.parse(path)
		if (Option.isNone(route) || route.value._tag === routes.catchAll) return "not a screen of the template"
	}
	return undefined
}

const pages = (readdirSync(dist, { recursive: true }) as Array<string>).filter((file) => file.endsWith(".html"))
const linkedFrom = new Map<string, Set<string>>()
for (const file of pages) {
	const html = readFileSync(join(dist, file), "utf8")
	for (const [, raw] of html.matchAll(/\shref="([^"]*)"/gu)) {
		const href = raw!.replaceAll("&amp;", "&")
		// another site, a fragment, mail, and the host's own email protection
		if (!href.startsWith("/") || href.startsWith("//") || href.startsWith("/cdn-cgi/")) continue
		const path = href.replace(/[?#].*$/u, "")
		if (!linkedFrom.has(path)) linkedFrom.set(path, new Set())
		linkedFrom.get(path)!.add(`/${file.replace(/(\/?index)?\.html$/u, "")}`)
	}
}

const dead = [...linkedFrom].flatMap(([path, from]) => {
	const reason = deadBecause(path)
	return reason === undefined ? [] : [`${path} (${reason}), linked from ${[...from].slice(0, 3).join(", ")}${from.size > 3 ? ` and ${from.size - 3} more` : ""}`]
})
assert.equal(dead.length, 0, `Dead links:\n${dead.join("\n")}`)
console.log(`Verified ${linkedFrom.size} paths linked from ${pages.length} pages.`)
