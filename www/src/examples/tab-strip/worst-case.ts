import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { closeTab, moveTab, StripTab, TabStrip } from "../../../../src/TabStrip.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longFile, longTitle, longUrl } from "../_shared/worst-case.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 32rem)", overflow: "hidden", borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.raised },
	page: { minBlockSize: 120, padding: space.xl, backgroundColor: color.panel, color: color.muted, fontSize: font.sm, overflowWrap: "anywhere" },
})

const Message = UiSchema.TaggedEnum({
	OpenedTab: { id: Schema.String },
	ClosedTab: { id: Schema.String },
	MovedTab: { id: Schema.String, index: Schema.Number },
	AddedTab: {},
})

// a long title, a URL and a German compound with nowhere to break, "x", Arabic and Japanese labels,
// a short label with a long tooltip, unsaved changes, and forty tabs so the strip scrolls; the open
// one starts far along it
const start: ReadonlyArray<StripTab> = [
	{ id: "home", label: "Home", closable: false },
	{ id: "long", label: longTitle, dirty: true },
	{ id: "url", label: longUrl },
	{ id: "de", label: germanLabel },
	{ id: "x", label: "x" },
	{ id: "ar", label: "تقرير الإيرادات" },
	{ id: "ja", label: "月次レポート", dirty: true },
	{ id: "file", label: "Deck", title: longFile },
	...Array.from({ length: 32 }, (_, i) => ({ id: `report-${i + 1}`, label: `Report ${i + 1}` })),
]

export const TabStripWorstCase = Html.component({
	name: "TabStripWorstCase",
	model: Schema.Struct({ tabs: Schema.Array(StripTab), current: Schema.NullOr(Schema.String), added: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ tabs: start, current: "report-28", added: 32 }),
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
			h.div.attrs({ dir: "auto", ...sx(styles.page) }).children(
				model.tabs.find((tab) => tab.id === model.current)?.label ?? "No tabs open.",
			),
		),
})

export const example = { title: "Worst case" }
