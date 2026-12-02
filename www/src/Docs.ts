import { Component } from "@effect/ui"
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { CodeLines } from "./Code.ts"
import { contractOf } from "./ComponentContracts.ts"
import { categories, componentHref, componentIndex, components, previewOf, sourceHref } from "./components.ts"
import type { CatalogItem } from "./components.ts"
import { CopyIcon } from "./Copy.ts"
import { examplesOf, preloadExamples } from "./examples/index.ts"
import { documented } from "./generated/documented.ts"
import { highlight } from "./Highlight.ts"
import { Icon } from "./icons.ts"
import { InstallBlock } from "./Install.ts"
import { Scrollspy } from "./Motion.ts"
import { accessibility } from "./notes.ts"
import { Preview } from "./Preview.ts"
import { prerenderedPreviewAttrs } from "./PreviewAttrs.ts"

export const aiInterfacesHref = "/docs/ai-interfaces"

/** A one-line command with a copy button, for page headers. */
export const CommandBlock = <M>(h: Html.H<M>, value: string, accessibleName: string): View.Content<M> =>
	h.div.attr("class", "command-block").children(
		h.code.attr("translate", "no").children(value),
		CopyIcon(h, { key: value, props: { value, label: accessibleName } }),
	)

const ExampleBlock = Component.lazy("ExampleBlock", () => import("./ExampleBlock.ts").then((m) => m.ExampleBlock))
const ComponentReference = Component.lazy("ComponentReference", () => import("./Reference.ts").then((m) => m.ComponentReference))
const ContractExample = Component.lazy("ContractExample", () => import("./ContractExample.ts").then((m) => m.ContractExample))

export const docPages = [
	{ href: "/docs", label: "Introduction" },
	{ href: "/docs/installation", label: "Installation" },
	{ href: aiInterfacesHref, label: "AI interfaces" },
	{ href: componentIndex, label: "Components" },
] as const

export const DocsSidebar = <M>(h: Html.H<M>, current: string): View.Content<M> =>
	h.aside.attr("class", "docs-sidebar").children(DocsNav(h, current))

/** The documentation links, in the sidebar on wide screens and in the menu sheet on phones. */
export const DocsNav = <M>(h: Html.H<M>, current: string): View.Content<M> =>
	h.nav.attrs({ "aria-label": "Documentation", class: "docs-nav" }).children(
		h.div.attr("class", "sidebar-group").children(
			h.h2.children("Get started"),
			docPages.map(({ href, label }) => h.a.key(href).attrs({ href, "aria-current": current === href ? "page" : undefined }).children(label)),
		),
		categories.map(({ id, title, items }) =>
			h.div.key(id).attr("class", "sidebar-group").children(
				h.h2.children(title),
				items.map(({ slug, title }) => {
					const href = componentHref(slug)
					return h.a.key(slug).attrs({ href, "aria-current": href === current ? "page" : undefined }).children(title)
				}),
			),
		),
	)

/** The page's sections, with the one being read marked by a rail. */
export const OnThisPage = <M>(h: Html.H<M>, links: ReadonlyArray<readonly [string, string]>): View.Content<M> =>
	h.aside.attr("class", "on-this-page").children(
		h.h2.children("On this page"),
		h.nav.attrs({ "aria-label": "On this page", class: "toc" }).onMount(Scrollspy({})).children(
			links.map(([id, label]) => h.a.key(id).attr("href", `#${id}`).children(label)),
		),
	)

type Neighbor = { readonly href: string; readonly label: string } | undefined

/** A page's title row: its trail, the title with Copy page and previous and next, and its lede. */
const DocHeader = <M>(
	h: Html.H<M>,
	options: {
		readonly trail: ReadonlyArray<{ readonly href?: string; readonly label: string }>
		readonly title: string
		readonly description: string
		readonly previous: Neighbor
		readonly next: Neighbor
	},
): View.Content<M> =>
	h.header.attr("class", "doc-heading").children(
		options.trail.length === 0 ? null : h.nav.attrs({ "aria-label": "Breadcrumb", class: "breadcrumbs", "data-copy-skip": "" }).children(
			options.trail.flatMap((crumb, i) => [
				i === 0 ? null : Icon(h, "right", 13),
				crumb.href === undefined ? h.span.children(crumb.label) : h.a.attr("href", crumb.href).children(crumb.label),
			]),
		),
		h.div.attr("class", "doc-title-row").children(
			h.h1.children(options.title),
			h.div.attrs({ class: "doc-actions", "data-copy-skip": "" }).children(
				CopyIcon(h, { key: "page", props: { value: "", page: true, label: "Copy this page as Markdown", text: "Copy page" } }),
				NeighborLink(h, options.previous, "Previous", "left"),
				NeighborLink(h, options.next, "Next", "right"),
			),
		),
		h.p.attr("class", "lede").children(options.description),
	)

const NeighborLink = <M>(h: Html.H<M>, neighbor: Neighbor, direction: string, icon: "left" | "right"): View.Content<M> =>
	neighbor === undefined
		? h.span.attrs({ class: "icon-button", "aria-disabled": "true" }).children(Icon(h, icon, 16))
		: h.a.attrs({ href: neighbor.href, class: "icon-button", "aria-label": `${direction}: ${neighbor.label}`, title: neighbor.label }).children(Icon(h, icon, 16))

const pageNeighbors = (href: string): readonly [Neighbor, Neighbor] => {
	const index = docPages.findIndex((page) => page.href === href)
	return [docPages[index - 1], docPages[index + 1]]
}

const Section = <M>(h: Html.H<M>, id: string, title: string, children: View.Children<M, never>): View.Content<M> =>
	h.section.attrs({ id, class: "doc-section" }).children(h.h2.children(title), ...children)

const Code = <M>(h: Html.H<M>, source: string, label: string, lang = "ts"): View.Content<M> =>
	h.div.attr("class", "code-card").children(
		h.div.attr("class", "code-card-copy").children(CopyIcon(h, { key: source, props: { value: source, label: `Copy ${label}` } })),
		CodeLines(h, { lines: highlight(source), lang, numbers: false, label }),
	)

export function Intro<M>(h: Html.H<M>): View.Content<M> {
	const [previous, next] = pageNeighbors("/docs")
	const layers = [
		["Primitives", "Buttons, inputs, badges, avatars and alerts. One job each, no domain knowledge."],
		["Components", "One domain concept, fully interactive: a data grid, a board, a thread, a composer, run history."],
		["Blocks", "Screens built from components: an issue detail, an assistant panel, a run inspector."],
		["Templates", "Whole apps behind typed services: an issue tracker, a doc workspace, a coding agent."],
	] as const
	return h.article.attrs({ class: "doc-page", "data-copy-page": "" }).children(
		DocHeader(h, { trail: [], title: "Introduction", description: "Source you own for building whole apps with Effect UI and StyleX: issue trackers, doc workspaces, workflow builders, databases, coding agents and team assistants.", previous, next }),
		Section(h, "how-it-works", "How it works", [
			h.p.children("Pick a component and run its install command. The CLI copies its source, and the local files it depends on, into your app. From then on it's your code: read it, change it, keep it."),
			InstallBlock(h, { key: "button", props: { item: "button" } }),
		]),
		Section(h, "one-language", "One domain language", [
			h.p.children("Every piece speaks the same words. The records a table shows are the records a board, a calendar or a form shows. The person who wrote a comment is the actor in the activity feed and the audit log. A run’s status means the same thing on a canvas, in a timeline and in a list. So pieces snap together."),
			h.p.children("Components never fetch or write. They show the data you give them and ask for changes with events; your app decides, and answers with an outcome."),
		]),
		Section(h, "whats-inside", "What’s inside", [
			h.dl.attr("class", "layer-list").children(layers.map(([term, description]) =>
				h.div.key(term).children(h.dt.children(term), h.dd.children(description)))),
			h.div.attr("class", "inline-links").children(
				h.a.attrs({ href: "/docs/installation", class: "pill-link pill-link--primary" }).children("Installation", Icon(h, "arrow", 14)),
				h.a.attrs({ href: componentIndex, class: "pill-link" }).children("Browse components"),
				h.a.attrs({ href: aiInterfacesHref, class: "pill-link" }).children("Build AI interfaces"),
			),
		]),
	)
}

export const introLinks = [["how-it-works", "How it works"], ["one-language", "One domain language"], ["whats-inside", "What’s inside"]] as const

const setup = [
	["effect-ui", "Pin Effect UI", "Use the Effect UI snapshot the registry installs. Its exact version and overrides are recorded in package.json."],
	["stylex", "Configure StyleX", "Add the StyleX plugin to your app’s build and import a base stylesheet at your entry point."],
	["typescript", "Set up TypeScript", "Enable strict and exactOptionalPropertyTypes. Include ES2023 or newer and DOM in your library types."],
] as const

export function Installation<M>(h: Html.H<M>): View.Content<M> {
	const [previous, next] = pageNeighbors("/docs/installation")
	return h.article.attrs({ class: "doc-page", "data-copy-page": "" }).children(
		DocHeader(h, { trail: [{ href: "/docs", label: "Docs" }, { label: "Installation" }], title: "Installation", description: "Set up Effect UI and StyleX in your app, then add components with the shadcn CLI.", previous, next }),
		Section(h, "add-a-component", "Add a component", [
			InstallBlock(h, { key: "form-controls", props: { item: "form-controls" } }),
			h.p.children("Components install under ", h.code.children("src/ui/uicontext/components/"), ". The ", h.code.children("button"), " item installs at ", h.code.children("src/ui/uicontext/button.ts"), "."),
			h.p.children("Add ", h.code.children("#<commit-sha>"), " to the item name to pin its source to a revision."),
		]),
		...setup.map(([id, title, description]) => Section(h, id, title, [
			h.p.children(description),
			id === "effect-ui" ? h.a.attr("href", sourceHref("package.json")).children("View the pinned dependencies", Icon(h, "diagonal", 13))
				: id === "stylex" ? h.a.attr("href", "https://stylexjs.com/docs/learn/installation/vite/").children("StyleX setup for Vite", Icon(h, "diagonal", 13)) : null,
		])),
		Section(h, "bun-workspaces", "Bun workspaces", [
			h.p.children("For items that use ", h.code.children("@effect/ui-kit"), ", set a root package override for ", h.code.children("@effect/ui"), " to the registry’s pinned snapshot."),
			h.a.attr("href", sourceHref("README.md") + "#app-setup").children("View the override", Icon(h, "diagonal", 13)),
		]),
		Section(h, "full-registry", "Install everything", [
			h.p.children("Every component, theme and helper at once."),
			InstallBlock(h, { key: "all", props: { item: "all" } }),
		]),
	)
}

export const installationLinks = [
	["add-a-component", "Add a component"],
	...setup.map(([id, title]) => [id, title] as const),
	["bun-workspaces", "Bun workspaces"],
	["full-registry", "Install everything"],
] as const

/** Code for items whose preview isn't an example file yet. */
const usage: Readonly<Record<string, string>> = {
	"data-table": 'import { DataTable } from "./ui/uicontext/components/DataTable.ts"\n\nDataTable(h, {\n  caption: "Projects",\n  rows,\n  rowKey: (row) => row.id,\n  empty: "No projects yet.",\n  columns: [{ key: "name", heading: "Name", rowHeader: true, cell: (row) => row.name }],\n})',
	"copy-button": 'import { CopyButton } from "./ui/uicontext/components/CopyButton.ts"\n\nCopyButton(h, { props: { value: "workflow.run", label: "Copy" } })',
	"button-family": 'import { Button, Toggle } from "./ui/uicontext/components/Button.ts"\n\nButton(h, { tone: "primary" }).children("Save changes")\nToggle(h, { pressed }).on("click", ClickedPin()).children("Pin")',
}

/** Loads the code-split modules the page of the component `slug` renders beyond its preview. */
export const preloadComponentDocument = (slug: string): Promise<void> =>
	Promise.all([
		ComponentReference.preload(),
		examplesOf(slug) === undefined ? undefined : Promise.all([ExampleBlock.preload(), preloadExamples(slug)]),
		contractOf(slug) === undefined ? undefined : ContractExample.preload(),
	]).then(() => undefined)

export function ComponentDocument<M>(h: Html.H<M>, item: CatalogItem): View.Content<M> {
	const index = components.indexOf(item)
	const [previous, next] = [components[index - 1], components[index + 1]].map((neighbor): Neighbor =>
		neighbor === undefined ? undefined : { href: componentHref(neighbor.slug), label: neighbor.title })
	const category = categories.find(({ items }) => items.includes(item))
	const sample = examplesOf(item.slug) === undefined && Object.hasOwn(usage, item.slug) ? usage[item.slug] : undefined
	const contract = contractOf(item.slug)
	const notes = Object.hasOwn(accessibility, item.slug) ? accessibility[item.slug] : undefined
	const related = (category?.items ?? []).filter((other) => other !== item).slice(0, 6)
	const fallback = (result: { readonly _tag: string }) => h.p.attrs({ role: "status", class: "preview-wait" }).children(
		result._tag === "Failure" ? "Couldn’t load this part of the page. Reload to retry." : "Loading…",
	)
	return h.article.attrs({ class: "doc-page component-document", "data-copy-page": "" }).children(
		DocHeader(h, {
			trail: [{ href: componentIndex, label: "Components" }, { label: category?.title ?? "" }],
			title: item.title,
			description: item.description,
			previous,
			next,
		}),
		h.section.attrs({ id: "preview", class: "doc-section doc-section--example", "aria-label": `${item.title} example`, ...prerenderedPreviewAttrs }).children(
			examplesOf(item.slug) === undefined
				? Preview(h, { key: item.slug, props: { slug: previewOf(item.slug), item: item.slug } })
				: ExampleBlock(h, { key: item.slug, props: { slug: item.slug }, fallback }),
		),
		ComponentReference(h, { key: item.slug, props: { slug: item.slug }, fallback }),
		sample === undefined ? null : Section(h, "usage", "Usage", [Code(h, sample, "the usage example")]),
		contract === undefined ? null : Section(h, "integration", "Wiring it to your app", [
			...contract.guidance.map((paragraph) => h.p.key(paragraph).children(paragraph)),
			ContractExample(h, { key: item.slug, props: { slug: contract.slug }, fallback }),
		]),
		notes === undefined ? null : Section(h, "accessibility", "Accessibility", [h.ul.attr("class", "doc-list").children(
			notes.map((note) => h.li.key(note).children(note.split(/(`[^`]+`)/u).map((part) => (part.startsWith("`") ? h.code.children(part.slice(1, -1)) : part)))),
		)]),
		Section(h, "source", "Source", [h.ul.attr("class", "source-files").children(item.sources.map((path) => h.li.key(path).children(
			h.a.attr("href", sourceHref(path)).children(Icon(h, "file", 14), h.span.children(path), Icon(h, "diagonal", 13)),
		)))]),
		related.length === 0 ? null : Section(h, "related", "Related", [h.ul.attr("class", "related-grid").children(related.map((other) =>
			h.li.key(other.slug).children(h.a.attrs({ href: componentHref(other.slug), class: "related-card" }).children(
				h.strong.children(other.title),
				h.span.children(other.description),
			))))]),
	)
}

export const componentLinks = (slug: string): ReadonlyArray<readonly [string, string]> => [
	["preview", "Example"],
	["installation", "Installation"],
	...(documented.has(slug) ? [["api", "API reference"]] as const : []),
	...(examplesOf(slug) === undefined && Object.hasOwn(usage, slug) ? [["usage", "Usage"]] as const : []),
	...(contractOf(slug) === undefined ? [] : [["integration", "Wiring it to your app"]] as const),
	...(Object.hasOwn(accessibility, slug) ? [["accessibility", "Accessibility"]] as const : []),
	["source", "Source"],
	["related", "Related"],
]

export const DocsLayout = <M>(
	h: Html.H<M>, current: string, children: View.Children<M, never>, links: ReadonlyArray<readonly [string, string]> = [],
): View.Content<M> => h.div.attr("class", links.length === 0 ? "docs-layout docs-layout--wide" : "docs-layout").children(
	DocsSidebar(h, current),
	h.div.attr("class", "docs-content").children(children),
	links.length === 0 ? null : OnThisPage(h, links),
)

export const docNeighbors = pageNeighbors
export { DocHeader }
