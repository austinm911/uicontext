import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { catalog } from "../../scripts/catalog.ts"
import { Button } from "../../src/Button.ts"
import { CopyButton } from "../../src/CopyButton.ts"
import { Input, Select } from "../../src/FormControls.ts"
import { sx } from "../../src/Sx.ts"
import { color, font, radius, space } from "../../src/tokens.stylex.ts"
import { sectionSlugs } from "./sections/index.ts"

const groups = ["All", ...Object.keys(catalog)]
const items = Object.entries(catalog).flatMap(([group, entries]) =>
	Object.entries(entries).map(([slug, [title, description]]) => ({ group, slug, title, description })),
)
const combinedPreviews: Readonly<Record<string, string>> = {
	"agent-tools": "agent",
	"button-family": "button-family",
	"data-table": "native-controls",
	"form-controls": "native-controls",
	"page-header": "native-controls",
	callout: "native-controls",
	"copy-button": "catalog",
	thread: "conversation",
	composer: "conversation",
	stream: "conversation",
	approval: "conversation",
	ask: "conversation",
	cite: "provenance",
	attribution: "provenance",
	property: "records",
	status: "records",
}
const independentPreviews = new Set([...sectionSlugs, "button", "button-family", "dialog", "popover", "picker"])
const installPrefix = "npx shadcn@latest add checkfu/uicontext/"
const pageSize = 12

const Message = UiSchema.TaggedEnum({
	ChangedQuery: { query: Schema.String },
	ChangedGroup: { group: Schema.String },
	ClickedShowMore: {},
})

const styles = stylex.create({
	root: { display: "grid", gap: space.xl, scrollMarginBlockStart: "7rem" },
	heading: { margin: 0, fontSize: "1.375rem", lineHeight: 1.25, fontWeight: 650, letterSpacing: "-0.02em" },
	filters: { display: "flex", alignItems: "end", flexWrap: "wrap", gap: space.lg },
	search: { flex: "1 1 15rem", minInlineSize: 0, display: "grid", gap: space.xs },
	category: { flex: "0 1 15rem", minInlineSize: 0, display: "grid", gap: space.xs },
	label: { fontSize: font.sm, fontWeight: 600 },
	results: { margin: 0, color: color.muted, fontSize: font.sm },
	grid: {
		listStyle: "none",
		padding: 0,
		margin: 0,
		display: "grid",
		gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 17rem), 1fr))",
		gap: space.lg,
	},
	item: {
		minInlineSize: 0,
		display: "grid",
		gridTemplateRows: "auto 1fr auto auto",
		gap: space.md,
		padding: space.xl,
		backgroundColor: color.panel,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: radius.lg,
	},
	name: { margin: 0, fontSize: font.lg, fontWeight: 650, overflowWrap: "anywhere" },
	description: { margin: 0, color: color.muted, lineHeight: 1.5, overflowWrap: "anywhere" },
	command: {
		paddingBlock: space.sm,
		paddingInline: space.md,
		backgroundColor: color.app,
		borderRadius: radius.sm,
		fontFamily: font.mono,
		fontSize: font.xs,
		overflowWrap: "anywhere",
	},
	actions: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.lg },
	link: {
		color: color.accent,
		textUnderlineOffset: 3,
		outline: { default: null, ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: 2,
	},
})

export const Catalog = Html.component({
	name: "Catalog",
	model: Schema.Struct({ query: Schema.String, group: Schema.String, limit: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ query: "", group: "All", limit: pageSize }),
	update: {
		ChangedQuery: ($, { query }) => $.evolve({ query, limit: pageSize }),
		ChangedGroup: ($, { group }) => $.evolve({ group, limit: pageSize }),
		ClickedShowMore: ($) => $.evolve({ limit: (limit) => limit + pageSize }),
	},
	view: (h, model) => {
		const query = model.query.trim().toLowerCase()
		const matches = items.filter(({ group, slug, title, description }) =>
			(model.group === "All" || model.group === group) &&
			`${slug} ${title} ${description}`.toLowerCase().includes(query),
		)
		const visible = matches.slice(0, model.limit)
		return h.section.attrs({ id: "catalog", "aria-labelledby": "catalog-title", ...sx(styles.root) }).children(
			h.h2.attrs({ id: "catalog-title", ...sx(styles.heading) }).children("Installable components"),
			h.div.attrs(sx(styles.filters)).children(
				h.label.attrs(sx(styles.search)).children(
					h.span.attrs(sx(styles.label)).children("Search components"),
					Input(h).attrs({ type: "search", name: "component", autocomplete: "off", placeholder: "Try table…" })
						.value(model.query)
						.on("input", ({ value }) => Message.ChangedQuery({ query: value })),
				),
				h.label.attrs(sx(styles.category)).children(
					h.span.attrs(sx(styles.label)).children("Category"),
					Select(h).attr("name", "category").value(model.group)
						.on("change", ({ value }) => Message.ChangedGroup({ group: value }))
						.children(groups.map((group) => h.option.key(group).attr("value", group).children(group))),
				),
			),
			h.p.attrs({ role: "status", ...sx(styles.results) }).children(
				matches.length === 0 ? "No components match your search."
					: `Showing ${visible.length} of ${matches.length} components`,
			),
			visible.length === 0 ? null : h.ul.attrs(sx(styles.grid)).children(
				visible.map(({ slug, title, description }) => {
					const command = installPrefix + slug
					const preview = combinedPreviews[slug] ?? (independentPreviews.has(slug) ? slug : undefined)
					return h.li.key(slug).attrs(sx(styles.item)).children(
						h.h3.attrs(sx(styles.name)).children(title),
						h.p.attrs(sx(styles.description)).children(description),
						h.code.attrs({ translate: "no", ...sx(styles.command) }).children(command),
						h.div.attrs(sx(styles.actions)).children(
							CopyButton(h, { key: slug, props: { value: command, label: "Copy", accessibleName: `Copy install command for ${title}` } }),
							preview === undefined ? null : h.a.attrs({
								href: `#${preview}`,
								"aria-label": `Preview ${title}`,
								...sx(styles.link),
							}).children("Preview"),
						),
					)
				}),
			),
			visible.length >= matches.length ? null
				: h.div.children(Button(h).on("click", Message.ClickedShowMore()).children("Show more components")),
		)
	},
})
