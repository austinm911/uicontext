import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { InlineDatabase } from "../../../../src/InlineDatabase.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"
import { only } from "../../../../src/Emit.ts"
import { germanLabel, longTitle, longUrl } from "../_shared/worst-case.ts"

// A collection named with a German compound, eight views whose names run long, in Arabic, Chinese,
// one letter and emoji, a view of 10,000 records, a view with none, and rows with the longest titles.

const styles = stylex.create({
	frame: { inlineSize: "min(36rem, 100%)" },
	list: { margin: 0, padding: 0, listStyle: "none", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.control },
	row: { display: "flex", justifyContent: "space-between", gap: space.md, paddingBlock: space.sm, paddingInline: space.md, fontSize: font.sm, color: color.fg, overflowWrap: "anywhere" },
	meta: { color: color.muted, flexShrink: 0 },
})

const views = [
	{ id: "all", label: "Every invoice across every workspace, newest first", layout: "table" },
	{ id: "de", label: germanLabel, layout: "list" },
	{ id: "ar", label: "الفواتير المتأخرة", layout: "board" },
	{ id: "zh", label: "我的发票", layout: "list" },
	{ id: "x", label: "x", layout: "list" },
	{ id: "emoji", label: "🧾🦊", layout: "table" },
	{ id: "empty", label: "Disputed", layout: "list" },
	{ id: "archive", label: "Archive 2019–2026", layout: "table" },
] as const

const rows = [
	{ id: "r1", title: longTitle, owner: "Christopher Alexander Montgomery III" },
	{ id: "r2", title: longUrl, owner: "J" },
	{ id: "r3", title: "顧客の請求書でPDFの会社名が切れる問題 🧾", owner: "王秀英" },
	{ id: "r4", title: "x", owner: "🦊 Fox" },
]

const Message = UiSchema.TaggedEnum({ PickedView: { view: Schema.String }, Renamed: { title: Schema.String } })

export const InlineDatabaseWorstCase = Html.component({
	name: "InlineDatabaseWorstCase",
	model: Schema.Struct({ view: Schema.String, title: Schema.String }),
	message: Message,
}).make({
	init: () => ({ view: "all", title: `${germanLabel}übersichtsdatenbank` }),
	update: {
		PickedView: ($, { view }) => $.evolve({ view }),
		Renamed: ($, { title }) => $.evolve({ title }),
	},
	view: (h, { view, title }) => {
		const count = view === "empty" ? 0 : view === "all" ? 10_000 : view === "x" ? 1 : rows.length
		return h.div.attrs(sx(styles.frame)).children(
			InlineDatabase(h, {
				props: { block: "worst", title, views, view, count, empty: "No disputed invoices.", create: "New invoice" },
				onEmit: only({
					RequestedView: ({ view }) => Message.PickedView({ view }),
					RequestedTitle: ({ title }) => Message.Renamed({ title }),
				}),
				slots: {
					view: h.ul.attrs(sx(styles.list)).children(
						(view === "x" ? rows.slice(3) : rows).map((r) =>
							h.li.key(r.id).attrs(sx(styles.row)).children(h.span.children(r.title), h.span.attrs(sx(styles.meta)).children(r.owner)),
						),
					),
				},
			}),
		)
	},
})

export const example = { title: "Worst case" }
