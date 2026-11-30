import { UiSchema } from "@effect/ui"
import type { View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { categories, componentHref, components } from "./components.ts"
import { Icon } from "./icons.ts"

const Message = UiSchema.TaggedEnum({
	Searched: { query: Schema.String },
	Filtered: { category: Schema.String },
})
const groups = [{ id: "all", title: "All components" }, ...categories]

export const Catalog = Html.component({
	name: "Catalog",
	model: Schema.Struct({ query: Schema.String, category: Schema.String }),
	message: Message,
}).make({
	init: () => ({ query: "", category: "all" }),
	update: {
		Searched: ($, { query }) => $.evolve({ query }),
		Filtered: ($, { category }) => $.evolve({ category }),
	},
	view: (h, { query, category }): View.Content<typeof Message.Type> => {
		const terms = query.toLowerCase().trim()
		const visible = categories
			.filter(({ id }) => category === "all" || category === id)
			.map((group) => ({
				...group,
				items: group.items.filter(({ slug, title, description }) => `${title} ${slug} ${description}`.toLowerCase().includes(terms)),
			}))
			.filter(({ items }) => items.length > 0)
		const count = visible.reduce((total, { items }) => total + items.length, 0)
		return h.article.attr("class", "catalog-page").children(
			h.header.attr("class", "doc-heading").children(h.h1.children("Components")),
			h.label.attr("class", "catalog-search").children(
				Icon(h, "search", 18),
				h.span.attr("class", "visually-hidden").children("Search components"),
				h.input.attrs({ id: "component-search", type: "search", placeholder: "Search components…", autocomplete: "off" })
					.value(query).on("input", ({ value }) => Message.Searched({ query: value })),
			),
			h.div.attrs({ class: "catalog-filters", role: "group", "aria-label": "Component category" }).children(
				groups.map(({ id, title }) => h.button.key(id).attrs({ type: "button", "aria-pressed": String(category === id) })
					.on("click", Message.Filtered({ category: id })).children(title)),
			),
			h.p.attrs({ class: "visually-hidden", role: "status" }).children(`${count} of ${components.length} components`),
			count === 0 ? h.p.attr("class", "catalog-empty").children("No components match that search.") : null,
			visible.map(({ id, title, items }) =>
				h.section.key(id).attrs({ id, class: "catalog-group" }).children(
					h.h2.children(title),
					h.ul.attr("class", "catalog-grid").children(
						items.map((item) => h.li.key(item.slug).children(
							h.a.attrs({ href: componentHref(item.slug), class: "catalog-card" }).children(
								h.span.attr("class", "catalog-card-title").children(h.strong.children(item.title)),
								h.span.attr("class", "catalog-card-description").children(item.description),
							),
						)),
					),
				),
			),
		)
	},
})
