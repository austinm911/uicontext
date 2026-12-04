import { Component } from "@effect/ui"
import { starters } from "../../scripts/starters.ts"

/** A template's root: it brings its own in-memory router, and its manifest says what props it takes. */
export type TemplateRoot = Component.Lazy<Readonly<Record<string, unknown>>, never>

// Each template's App.ts in a chunk of its own, loaded when something first shows it.
const apps = import.meta.glob<Readonly<Record<string, Component.Any>>>("../../src/templates/*/App.ts")

export const templateRoots: Readonly<Record<string, TemplateRoot>> = Object.fromEntries(Object.entries(starters).map(([slug, { dir, entry }]) => {
	const load = apps[`../../src/templates/${dir}/App.ts`]
	if (load === undefined) throw new Error(`The template ${slug} has no src/templates/${dir}/App.ts.`)
	return [slug, Component.lazy(entry, () => load().then((module) => {
		const root = module[entry]
		if (root === undefined) throw new Error(`src/templates/${dir}/App.ts exports no ${entry}.`)
		return root
	})) as TemplateRoot]
}))

export const templateRoot = (slug: string): TemplateRoot => {
	const root = templateRoots[slug]
	if (root === undefined) throw new Error(`No template is named ${slug}.`)
	return root
}
