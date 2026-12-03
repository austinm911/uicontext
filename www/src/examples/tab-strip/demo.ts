import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { closeTab, moveTab, StripTab, TabStrip } from "../../../../src/kit/TabStrip.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, radius, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 36rem)", overflow: "hidden", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: radius.lg, backgroundColor: color.raised },
	page: { minBlockSize: 120, padding: space.xl, backgroundColor: color.panel, color: color.muted, fontSize: font.sm },
})

const Message = UiSchema.TaggedEnum({
	OpenedTab: { id: Schema.String },
	ClosedTab: { id: Schema.String },
	MovedTab: { id: Schema.String, index: Schema.Number },
	AddedTab: {},
})

const start: ReadonlyArray<StripTab> = [
	{ id: "overview", label: "Overview", closable: false },
	{ id: "customers", label: "Customers" },
	{ id: "billing", label: "Billing" },
	{ id: "acme", label: "Acme Corporation", dirty: true },
	{ id: "globex", label: "Globex" },
]

// The page keeps the tabs and which is open; the strip asks to show, close, move and add them
export const OpenTabs = Html.component({
	name: "OpenTabs",
	model: Schema.Struct({ tabs: Schema.Array(StripTab), current: Schema.NullOr(Schema.String), added: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ tabs: start, current: "overview", added: 0 }),
	update: {
		OpenedTab: ($, { id }) => $.evolve({ current: id }),
		ClosedTab: ($, { id }) => $.evolve(closeTab($.model.tabs, id, $.model.current)),
		MovedTab: ($, { id, index }) => $.evolve({ tabs: moveTab($.model.tabs, id, index) }),
		AddedTab: ($) => {
			const id = `report-${$.model.added + 1}`
			return $.evolve({ tabs: [...$.model.tabs, { id, label: `Report ${$.model.added + 1}` }], current: id, added: $.model.added + 1 })
		},
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			TabStrip(h, {
				props: { label: "Open tabs", tabs: model.tabs, current: model.current, addLabel: "New report" },
				onEmit: {
					RequestedSelect: ({ id }) => Message.OpenedTab({ id }),
					RequestedClose: ({ id }) => Message.ClosedTab({ id }),
					RequestedMove: ({ id, index }) => Message.MovedTab({ id, index }),
					RequestedNew: () => Message.AddedTab(),
				},
			}),
			h.div.attrs(sx(styles.page)).children(
				model.tabs.find((tab) => tab.id === model.current)?.label ?? "No tabs open.",
			),
		),
})

export const example = { title: "Open tabs" }
