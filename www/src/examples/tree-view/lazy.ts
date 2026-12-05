import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { sx } from "../../../../src/Sx.ts"
import { TreeNode, TreeView } from "../../../../src/TreeView.ts"
import { color, corner, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	panel: { inlineSize: "min(100%, 22rem)", padding: space.xs, borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel },
})

// a store's catalog: the top categories come with the page, the rest load when a category opens
const top: ReadonlyArray<TreeNode> = [
	{ id: "kitchen", parent: null, label: "Kitchen", meta: "1,204", hasChildren: true },
	{ id: "outdoor", parent: null, label: "Outdoor", meta: "873", hasChildren: true },
	{ id: "lighting", parent: null, label: "Lighting", meta: "412", hasChildren: true },
	{ id: "gift-cards", parent: null, label: "Gift cards", meta: "6" },
]

const below: Readonly<Record<string, ReadonlyArray<readonly [string, string]>>> = {
	kitchen: [["Cookware", "318"], ["Knives", "96"], ["Small appliances", "441"], ["Tableware", "349"]],
	outdoor: [["Grills", "122"], ["Garden furniture", "507"], ["Planters", "244"]],
	lighting: [["Pendants", "131"], ["Floor lamps", "88"], ["Bulbs", "193"]],
}

const Message = UiSchema.TaggedEnum({
	ChangedExpanded: { expanded: Schema.Array(Schema.String) },
	Selected: { id: Schema.String },
	Loaded: { parent: Schema.String, nodes: Schema.Array(TreeNode) },
})

// stands in for the API: answers after a moment
const LoadCategory = Command.make("Example.LoadCategory", { args: { parent: Schema.String } }, ({ parent }) =>
	Effect.sleep(700).pipe(
		Effect.as(
			Message.Loaded({
				parent,
				nodes: (below[parent] ?? []).map(([label, count]) => ({ id: `${parent}/${label.toLowerCase().replaceAll(" ", "-")}`, parent, label, meta: count })),
			}),
		),
	),
)

export const CatalogCategories = Html.component({
	name: "CatalogCategories",
	model: Schema.Struct({ nodes: Schema.Array(TreeNode), expanded: Schema.Array(Schema.String), selected: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ nodes: top, expanded: [], selected: null }),
	update: {
		ChangedExpanded: ($, { expanded }) => {
			const opened = expanded.filter((id) => !$.model.expanded.includes(id))
			const missing = opened.filter((id) => !$.model.nodes.some((n) => n.parent === id))
			const step = $.evolve({ expanded })
			return missing.reduce((s, parent) => s.run(LoadCategory.make({ parent })), step)
		},
		Selected: ($, { id }) => $.evolve({ selected: id }),
		Loaded: ($, { parent, nodes }) =>
			$.model.nodes.some((n) => n.parent === parent) ? $.model : $.evolve({ nodes: (list) => [...list, ...nodes] }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.panel)).children(
			TreeView(h, {
				props: { label: "Categories", nodes: model.nodes, expanded: model.expanded, selected: model.selected, plain: true },
				onEmit: {
					RequestedExpanded: ({ expanded }) => Message.ChangedExpanded({ expanded }),
					RequestedSelect: ({ id }) => Message.Selected({ id }),
				},
			}),
		),
})

export const example = {
	title: "Children that load when opened",
	description: "`hasChildren` draws a folder before its children arrive; opening it shows Loading… until they do.",
	order: 1,
}
