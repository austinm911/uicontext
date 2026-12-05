import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { moveItem, SortableList } from "../../../../src/SortableList.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { inlineSize: "min(100%, 26rem)" },
	dot: { inlineSize: 8, blockSize: 8, borderRadius: corner.pill, backgroundColor: color.success },
	off: { backgroundColor: color.lineStrong },
	state: { fontSize: font.xs },
	meta: { display: "inline-flex", alignItems: "center", gap: space.xs },
})

const Message = UiSchema.TaggedEnum({ Reordered: { from: Schema.Number, to: Schema.Number } })

// the order of a home dashboard's cards, with whether each shows
export const DashboardCards = Html.component({
	name: "DashboardCards",
	model: Schema.Struct({ cards: Schema.Array(Schema.Struct({ id: Schema.String, title: Schema.String, shown: Schema.Boolean })) }),
	message: Message,
}).make({
	init: () => ({
		cards: [
			{ id: "revenue", title: "Revenue this month", shown: true },
			{ id: "signups", title: "New signups", shown: true },
			{ id: "churn", title: "Churn risk", shown: false },
			{ id: "tickets", title: "Open tickets", shown: true },
		],
	}),
	update: { Reordered: ($, { from, to }) => $.evolve({ cards: (c) => moveItem(c, from, to) }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			SortableList(h, {
				label: "Dashboard cards",
				items: model.cards.map((c) => ({
					id: c.id,
					label: c.title,
					meta: h.span.attrs(sx(styles.meta)).children(h.span.attrs({ "aria-hidden": "true", ...sx(styles.dot, !c.shown && styles.off) }), h.span.attrs(sx(styles.state)).children(c.shown ? "Shown" : "Hidden")),
				})),
				onReorder: (from, to) => Message.Reordered({ from, to }),
			}),
		),
})

export const example = {
	title: "A dashboard's cards",
	description: "`meta` holds anything at the row's end. Without `numbered` the rows carry no rank.",
	order: 1,
}
