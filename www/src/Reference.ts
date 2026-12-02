import type { View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import type { ApiEntry, ApiRow } from "../../scripts/api-reference.ts"
import { api } from "./generated/api.ts"
import { InstallBlock } from "./Install.ts"

// The reference half of a component page: how to install the item, then the API of everything it
// exports, generated from the source (scripts/api-reference.ts). Loaded with the page, in its own
// chunk, so other pages don't carry every item's API.

/** Inline code in a description: `RequestedCreate` becomes <code>. */
const Prose = <M>(h: Html.H<M>, text: string): View.Content<M> =>
	h.span.children(text.split(/(`[^`]+`)/u).map((part) => (part.startsWith("`") && part.endsWith("`") ? h.code.children(part.slice(1, -1)) : part)))

const Table = <M>(h: Html.H<M>, caption: string, head: ReadonlyArray<string>, rows: ReadonlyArray<View.Content<M>>, kind = "props"): View.Content<M> =>
	h.div.attr("class", "table-scroll").children(
		h.table.attr("class", `api-table api-table--${kind}`).children(
			h.caption.attr("class", "visually-hidden").children(caption),
			h.thead.children(h.tr.children(head.map((cell) => h.th.key(cell).attr("scope", "col").children(cell)))),
			h.tbody.children(rows),
		),
	)

const PropRows = <M>(h: Html.H<M>, rows: ReadonlyArray<ApiRow>) =>
	rows.map((row) =>
		h.tr.key(row.name).children(
			h.td.children(h.code.attr("class", "api-name").children(row.name), row.required ? h.span.attr("class", "api-required").children("required") : null),
			h.td.children(h.code.attr("class", "type-chip").children(row.type)),
			h.td.children(row.default === null ? h.span.attr("class", "api-none").children("—") : h.code.attr("class", "type-chip type-chip--plain").children(row.default)),
			h.td.children(row.description === "" ? h.span.attr("class", "api-none").children("—") : Prose(h, row.description)),
		),
	)

const Entry = <M>(h: Html.H<M>, entry: ApiEntry, single: boolean): View.Content<M> =>
	h.div.key(entry.name).attr("class", "api-entry").children(
		single ? null : h.h3.attrs({ id: `api-${entry.name.toLowerCase()}` }).children(entry.name, h.span.attr("class", "api-kind").children(entry.kind === "component" ? "Component" : "View function")),
		...(entry.props.length === 0 ? [] : [
			h.h4.children(entry.kind === "component" ? "Props" : "Options"),
			Table(h, `${entry.name} ${entry.kind === "component" ? "props" : "options"}`, ["Name", "Type", "Default", "Description"], PropRows(h, entry.props)),
		]),
		...(entry.events.length === 0 ? [] : [
			h.h4.children("Events"),
			Table(h, `${entry.name} events`, ["Event", "Payload", "Description"], entry.events.map((row) =>
				h.tr.key(row.name).children(
					h.td.children(h.code.attr("class", "api-name").children(row.name)),
					h.td.children(h.code.attr("class", "type-chip").children(row.type)),
					h.td.children(row.description === "" ? h.span.attr("class", "api-none").children("—") : Prose(h, row.description)),
				)), "events"),
		]),
		...(entry.slots.length === 0 ? [] : [
			h.h4.children("Slots"),
			h.p.attr("class", "api-slots").children(entry.slots.map((slot, i) => h.span.key(slot).children(i === 0 ? "" : ", ", h.code.children(slot)))),
		]),
		...(entry.agent.length === 0 ? [] : [
			h.h4.children("Agent actions"),
			Table(h, `What agents can do with ${entry.name}`, ["Action", "Description"], entry.agent.map((action) =>
				h.tr.key(action.name).children(
					h.td.children(h.code.attr("class", "api-name").children(action.name), action.consequential ? h.span.attr("class", "api-required").children("asks first") : null),
					h.td.children(action.description === "" ? h.span.attr("class", "api-none").children("—") : Prose(h, action.description)),
				)), "actions"),
		]),
	)

export const ComponentReference = Html.component({
	name: "ComponentReference",
	props: Schema.Struct({ slug: Schema.String }),
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) => {
		const { slug } = h.props
		const item = Object.hasOwn(api, slug) ? api[slug] : undefined
		return h.div.attr("class", "doc-sections").children(
			h.section.attrs({ id: "installation", class: "doc-section" }).children(
				h.h2.children("Installation"),
				InstallBlock(h, { key: slug, props: { item: slug, files: item?.files ?? [], dependencies: item?.dependencies ?? [] } }),
			),
			item === undefined || item.entries.length === 0 ? null : h.section.attrs({ id: "api", class: "doc-section" }).children(
				h.h2.children("API reference"),
				item.entries.map((entry) => Entry(h, entry, item.entries.length === 1)),
			),
		)
	},
})

