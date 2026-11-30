import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Filter, FilterBar, filterItems, SavedView } from "../../../src/kit/Filter.ts"
import { List } from "../../../src/kit/List.ts"
import { sx } from "../../../src/Sx.ts"
import { color, radius } from "../../../src/tokens.stylex.ts"
import { gallery, Section } from "../Section.ts"
import { sampleItems, sampleProperties } from "./List.ts"

// K-FILTER over a K-LIST of five thousand issues, filtered on the client with `filterItems`.
// Saved views are kept in the section's Model, as an app would keep them on its server.

const FilterSectionMessage = UiSchema.TaggedEnum({
	ChangedFilterSection: { filter: Filter },
	SelectedViewSection: { view: Schema.String },
	RequestedSaveViewSection: { view: Schema.NullOr(Schema.String), label: Schema.String, filter: Filter },
	RequestedDeleteViewSection: { view: Schema.String },
	ClickedLockViews: {},
})

const items = sampleItems(5000)

const initialViews: ReadonlyArray<SavedView> = [
	{ id: "all", label: "All issues", filter: { conditions: [], match: "all" }, shared: true },
	{
		id: "urgent-bugs",
		label: "Urgent bugs",
		filter: {
			conditions: [
				{ key: "priority", op: "is", value: ["urgent"] },
				{ key: "labels", op: "hasAny", value: ["bug"] },
			],
			match: "all",
		},
		shared: true,
	},
	{
		id: "mine",
		label: "Ada's open work",
		filter: {
			conditions: [
				{ key: "assignee", op: "is", value: ["ada"] },
				{ key: "status", op: "isNot", value: ["done"] },
			],
			match: "all",
		},
	},
]

const styles = stylex.create({
	frame: {
		height: 320,
		overflow: "hidden",
		borderRadius: radius.lg,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.panel,
	},
})

export const FilterSection = Html.component({
	name: "FilterSection",
	model: Schema.Struct({
		views: Schema.Array(SavedView),
		view: Schema.String,
		filter: Filter,
		locked: Schema.Boolean,
		said: Schema.String,
	}),
	message: FilterSectionMessage,
}).make({
	init: () => ({ views: initialViews, view: "urgent-bugs", filter: initialViews[1]!.filter, locked: false, said: "" }),
	update: {
		ChangedFilterSection: ($, { filter }) => $.evolve({ filter }),
		SelectedViewSection: ($, { view }) =>
			$.evolve({ view, filter: $.model.views.find((v) => v.id === view)?.filter ?? $.model.filter }),
		RequestedSaveViewSection: ($, { view, label, filter }) => {
			if (view !== null) {
				return $.evolve({
					views: (all) => all.map((v) => (v.id === view ? { ...v, filter } : v)),
					said: `Saved ${label}`,
				})
			}
			const id = `v${$.model.views.length + 1}`
			return $.evolve({ views: (all) => [...all, { id, label, filter }], view: id, said: `Created ${label}` })
		},
		RequestedDeleteViewSection: ($, { view }) => $.evolve({ views: (all) => all.filter((v) => v.id !== view) }),
		ClickedLockViews: ($) => $.evolve({ locked: (l) => !l }),
	},
	view: (h, model) => {
		const shown = filterItems(items, model.filter, sampleProperties)
		return Section(h, {
			title: "Filter bar and saved views",
			kit: "K-FILTER",
			note: "Each condition is a chip that opens its editor; Filter adds one. Changing a saved view's filter offers Save, Save as view and Reset; saving a shared view changes it for everyone, so an agent must name it. The list below is filtered on the client with filterItems.",
			children: [
				h.div.attrs(sx(gallery.row)).children(
					h.button
						.attrs({ type: "button" })
						.on("click", FilterSectionMessage.ClickedLockViews())
						.children(model.locked ? "Unlock views" : "Lock views"),
					model.said !== "" && h.span.attrs(sx(gallery.note)).children(model.said),
				),
				FilterBar(h, {
					props: {
						label: "Issues",
						agentId: "gallery-filter",
						properties: sampleProperties,
						filter: model.filter,
						views: model.views,
						view: model.view,
						locked: model.locked ? "Views are locked. Unlock them to change a view." : undefined,
						count: { shown: shown.length, total: items.length },
					},
					onEmit: {
						ChangedFilter: ({ filter }) => FilterSectionMessage.ChangedFilterSection({ filter }),
						SelectedView: ({ view }) => FilterSectionMessage.SelectedViewSection({ view }),
						RequestedSaveView: (e) => FilterSectionMessage.RequestedSaveViewSection(e),
						RequestedDeleteView: ({ view }) => FilterSectionMessage.RequestedDeleteViewSection({ view }),
					},
				}),
				h.div.attrs(sx(styles.frame)).children(
					List(h, {
						props: {
							label: "Filtered issues",
							agentId: "gallery-filtered-issues",
							items: shown,
							properties: sampleProperties,
							columns: [
								{ key: "priority", at: "start", compact: true },
								{ key: "status", at: "start", compact: true },
								{ key: "labels" },
								{ key: "assignee", compact: true },
							],
							selectable: false,
							empty: { title: "No issues match", hint: "Remove a condition to see more." },
						},
						onEmit: {
							RequestedEdit: () => undefined,
							RequestedAction: () => undefined,
							RequestedOpen: () => undefined,
							RequestedReorder: () => undefined,
							RequestedCreate: () => undefined,
							Selected: () => undefined,
						},
					}),
				),
			],
		})
	},
})

/** What agents may do in this section: collected into the docs' allow list (agent.config.ts). */
