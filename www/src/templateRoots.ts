import { Component } from "@effect/ui"
import { starters } from "../../scripts/starters.ts"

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
