import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { InlineEdit } from "../../../../src/InlineEdit.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	list: { display: "grid", margin: 0, padding: 0, listStyle: "none", inlineSize: "min(100%, 30rem)" },
	row: {
		display: "grid",
		gridTemplateColumns: "minmax(0, 1fr) auto",
		alignItems: "center",
		gap: space.md,
		paddingBlock: space.xs,
		paddingInline: space.sm,
		borderBlockEndWidth: stroke.hairline,
		borderBlockEndStyle: "solid",
		borderBlockEndColor: color.line,
	},
	rate: { fontSize: font.sm, color: color.muted, fontVariantNumeric: "tabular-nums" },
})

const Message = UiSchema.TaggedEnum({ Renamed: { id: Schema.String, value: Schema.String } })

// an invoice's line items: each description is edited in its row
export const LineItems = Html.component({
	name: "LineItems",
	model: Schema.Struct({ items: Schema.Array(Schema.Struct({ id: Schema.String, text: Schema.String, amount: Schema.String })) }),
	message: Message,
}).make({
	init: () => ({
		items: [
			{ id: "1", text: "Discovery workshop, 2 days", amount: "$3,200.00" },
			{ id: "2", text: "Checkout prototype", amount: "$5,750.00" },
			{ id: "3", text: "Usability sessions (6)", amount: "$1,800.00" },
		],
	}),
	update: { Renamed: ($, { id, value }) => $.evolve({ items: (items) => items.map((i) => (i.id === id ? { ...i, text: value } : i)) }) },
	view: (h, model) =>
		h.ul.attrs(sx(styles.list)).children(
			model.items.map((item) =>
				h.li.key(item.id).attrs(sx(styles.row)).children(
					InlineEdit(h, { key: item.id, props: { value: item.text, label: "Line item" }, onEmit: { Committed: ({ value }) => Message.Renamed({ id: item.id, value }) } }),
					h.span.attrs(sx(styles.rate)).children(item.amount),
				)),
		),
})

export const example = {
	title: "Rows in a list",
	description: "Enter or leaving the field saves; Escape puts the old text back. Empty text isn't saved.",
	order: 1,
}
