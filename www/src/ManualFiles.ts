import { Component } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { CodeBlock } from "./CodeBlock.ts"
import { Icon } from "./icons.ts"

// The Manual tab of an install block: every file the item installs, with its full text to copy, in
// the place the CLI would put it. Each file's text is its own chunk, loaded when the tab opens.

const texts = import.meta.glob<string>(["../../src/**/*.{ts,css,json}", "../../registry/**/*.{ts,css,json}"], { query: "?raw", import: "default" })

const repository = "https://github.com/checkfu/uicontext/blob/main/"

/** Where an installed file comes from in this repository. */
export const sourceOf = (target: string) =>
	target.startsWith("src/ui/uicontext/components/") ? `src/${target.slice("src/ui/uicontext/components/".length)}`
		: target.startsWith("src/ui/uicontext/") ? `registry/${target.slice("src/ui/uicontext/".length)}`
		// the app setup files that install at the app's root, such as vite.config.ts
		: `registry/app-setup/${target.slice(target.lastIndexOf("/") + 1)}`

const lazies = new Map<string, ReturnType<typeof lazyFile>>()
const lazyFile = (target: string) =>
	Component.lazy(`Install:${target}`, () => {
		const load = texts[`../../${sourceOf(target)}`]
		if (load === undefined) return Promise.reject(new Error(`No source for ${target}.`))
		return load().then((source) =>
			Html.component({ name: `Install:${target}`, model: Schema.Struct({}), message: Schema.Never }).make({
				init: () => ({}),
				update: ($) => $.model,
				view: (h) => CodeBlock(h, { key: target, props: { source: source.replace(/\n+$/u, ""), label: target, numbered: true, fold: 12 } }),
			}))
	})
const fileView = (target: string) => {
	let lazy = lazies.get(target)
	if (lazy === undefined) {
		lazy = lazyFile(target)
		lazies.set(target, lazy)
	}
	return lazy
}

export const ManualFiles = Html.component({
	name: "ManualFiles",
	props: Schema.Struct({ files: Schema.Array(Schema.String) }),
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) => {
		const fallback = (target: string) => (result: { readonly _tag: string }) =>
			h.p.attrs({ role: "status", class: "preview-wait preview-wait--code" }).children(
				result._tag === "Failure" ? `Couldn’t load ${target}. Open it on GitHub instead.` : "Loading…",
			)
		return h.ol.attr("class", "install-files").children(h.props.files.map((target) =>
			h.li.key(target).attr("class", "install-file").children(
				h.div.attr("class", "install-file-path").children(
					Icon(h, "file", 14),
					h.code.children(target),
					h.a.attrs({ href: repository + sourceOf(target), class: "install-file-link", "aria-label": `${target} on GitHub`, title: "View on GitHub" }).children(Icon(h, "diagonal", 13)),
				),
				fileView(target)(h, { key: target, fallback: fallback(target) }),
			),
		))
	},
})
