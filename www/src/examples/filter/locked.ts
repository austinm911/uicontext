import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { type SavedView, View, viewOf } from "../../../../src/domain/Record.ts"
import { filterItems, ViewToolbar } from "../../../../src/kit/Filter.ts"
import { dealFields, deals } from "./deals.ts"

// A guest can still filter, sort and switch views for themselves, but can't save, rename or delete
// the team's views: `locked` says why, and the save and view menus don't show.

const views: ReadonlyArray<SavedView> = [
	{ id: "open", label: "Open pipeline", shared: true, view: viewOf({ filter: { match: "any", conditions: [{ key: "stage", op: "isNot", value: ["won", "lost"] }] } }, "table") },
	{ id: "closing", label: "Closing this month", shared: true, view: viewOf({ sort: [{ key: "close", direction: "asc" }] }, "table") },
]

const Message = UiSchema.TaggedEnum({
	RequestedGuestView: { view: View },
	SelectedGuestView: { view: Schema.String },
})

export const GuestToolbar = Html.component({
	name: "GuestToolbar",
	model: Schema.Struct({ active: Schema.String, view: View }),
	message: Message,
}).make({
	init: () => ({ active: "open", view: views[0]!.view }),
	update: {
		RequestedGuestView: ($, { view }) => $.evolve({ view }),
		SelectedGuestView: ($, { view }) => $.evolve({ active: view, view: views.find((v) => v.id === view)?.view ?? $.model.view }),
	},
	view: (h, { active, view }) =>
		ViewToolbar(h, {
			props: {
				label: "Deals",
				agentId: "deals-guest",
				fields: dealFields,
				view,
				views,
				active,
				layouts: ["table", "board"],
				locked: "Only members can change views",
				count: { shown: filterItems(deals, view.filter, dealFields).length, total: deals.length },
				locale: "en-US",
			},
			onEmit: {
				RequestedView: ({ view }) => Message.RequestedGuestView({ view }),
				RequestedSelectView: ({ view }) => Message.SelectedGuestView({ view }),
				RequestedSaveView: () => undefined,
				RequestedDeleteView: () => undefined,
				RequestedRenameView: () => undefined,
				RequestedShareView: () => undefined,
				RequestedEditField: () => undefined,
			},
		}),
})

export const example = {
	title: "Locked views",
	description: "A guest filters and sorts for themselves; saving, renaming and deleting stay with members.",
	order: 4,
	stage: "fill",
}
