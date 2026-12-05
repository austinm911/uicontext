import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { NumberInput } from "../../../../src/NumberInput.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	card: {
		display: "grid",
		gap: space.lg,
		inlineSize: "min(100%, 22rem)",
		padding: space.xl,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
	},
	total: { display: "flex", justifyContent: "space-between", margin: 0, fontSize: font.sm, color: color.muted, fontVariantNumeric: "tabular-nums" },
	amount: { color: color.fg, fontWeight: 600 },
})

const PRICE = 12
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })

const Message = UiSchema.TaggedEnum({ UpdatedSeats: { seats: Schema.NullOr(Schema.Number) } })

// choosing seats on a plan: the total follows every step, and an empty field reads as no change
export const SeatPicker = Html.component({
	name: "SeatPicker",
	model: Schema.Struct({ seats: Schema.NullOr(Schema.Number) }),
	message: Message,
}).make({
	init: () => ({ seats: 12 }),
	update: { UpdatedSeats: ($, { seats }) => $.evolve({ seats }) },
	view: (h, { seats }) =>
		h.div.attrs(sx(styles.card)).children(
			NumberInput(h, {
				label: "Seats",
				value: seats,
				min: 1,
				max: 500,
				suffix: seats === 1 ? "seat" : "seats",
				description: "You're using 9. Up to 500 on this plan.",
				onChange: (next) => Message.UpdatedSeats({ seats: next }),
			}),
			h.p.attrs({ role: "status", ...sx(styles.total) }).children(
				`${money.format(PRICE)} × ${seats ?? 0}`,
				h.span.attrs(sx(styles.amount)).children(`${money.format(PRICE * (seats ?? 0))} / month`),
			),
		),
})

export const example = { title: "Seats" }
