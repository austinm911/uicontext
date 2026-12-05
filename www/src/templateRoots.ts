import { Component, type Route } from "effect/ui"
import { Option } from "effect"
import { starters } from "../../scripts/starters.ts"

// Each template's routes print under its full preview, so a link inside an embedded template is a
// real page: the issue tracker's `/issues/MOB-11` prints as `/blocks/issue-tracker/preview/issues/MOB-11`,
// which opens that screen in a new tab. www/public/_redirects serves those paths.
const routeModules = import.meta.glob<Readonly<Record<string, unknown>>>("../../src/templates/*/routes.ts", { eager: true })
const isUnion = (value: unknown): value is Route.AnyUnion =>
	(typeof value === "function" || (typeof value === "object" && value !== null))
	&& typeof (value as Partial<Route.AnyUnion>).setBase === "function" && typeof (value as Partial<Route.AnyUnion>).parse === "function"

const routesBySlug: Readonly<Record<string, Route.AnyUnion>> = Object.fromEntries(
	Object.entries(starters).flatMap(([slug, { dir }]) => {
		const routes = Object.values(routeModules[`../../src/templates/${dir}/routes.ts`] ?? {}).find(isUnion)
		if (routes === undefined) return []
		routes.setBase(`/blocks/${slug}/preview`)
		return [[slug, routes]]
	}),
)

/** The screen at `path` (`/deals/42`) in `slug`'s routes, for its root's `route` prop. */
export const templateRouteAt = (slug: string, path: string): unknown => {
	const routes = routesBySlug[slug]
	return routes === undefined ? undefined : Option.getOrUndefined(routes.parse(`/blocks/${slug}/preview${path === "/" ? "" : path}`))
}

/** A template's root: it brings its own in-memory router, and its manifest says what props it takes. */
export type TemplateRoot = Component.Lazy<Readonly<Record<string, unknown>>, never>

// Each template's App.ts in a chunk of its own, loaded when something first shows it.
const apps = import.meta.glob<Readonly<Record<string, Component.Any>>>("../../src/templates/*/App.ts")

/** Loads `slug`'s root component itself, to render on its own. */
export const loadTemplate = (slug: string): Promise<Component.Any> => {
	const template = starters[slug]
	if (template === undefined) return Promise.reject(new Error(`No template is named ${slug}.`))
	const { dir, entry } = template
	const load = apps[`../../src/templates/${dir}/App.ts`]
	if (load === undefined) return Promise.reject(new Error(`The template ${slug} has no src/templates/${dir}/App.ts.`))
	return load().then((module) => {
		const root = module[entry]
		if (root === undefined) throw new Error(`src/templates/${dir}/App.ts exports no ${entry}.`)
		return root
	})
}

export const templateRoots: Readonly<Record<string, TemplateRoot>> = Object.fromEntries(
	Object.entries(starters).map(([slug, { entry }]) => [slug, Component.lazy(entry, () => loadTemplate(slug)) as TemplateRoot]),
)

export const templateRoot = (slug: string): TemplateRoot => {
	const root = templateRoots[slug]
	if (root === undefined) throw new Error(`No template is named ${slug}.`)
	return root
}
