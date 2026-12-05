import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { formatCount } from "../../../../src/domain/Format.ts"
import { Slider } from "../../../../src/Slider.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	panel: {
		display: "grid",
		gap: space.xxl,
		inlineSize: "min(100%, 24rem)",
		padding: space.xl,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
	},
	results: { margin: 0, fontSize: font.sm, color: color.muted, fontVariantNumeric: "tabular-nums" },
})

// nightly prices of the listings a search found
const prices = Array.from({ length: 480 }, (_, i) => 40 + ((i * 37) % 460))

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })

const Message = UiSchema.TaggedEnum({
	MovedPrice: { low: Schema.Number, high: Schema.Number },
	MovedGuests: { guests: Schema.Number },
})

export const StayFilters = Html.component({
	name: "StayFilters",
	model: Schema.Struct({ low: Schema.Number, high: Schema.Number, guests: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ low: 80, high: 320, guests: 2 }),
	update: {
		MovedPrice: ($, { low, high }) => $.evolve({ low, high }),
		MovedGuests: ($, { guests }) => $.evolve({ guests }),
	},
	view: (h, { low, high, guests }) => {
		const found = prices.filter((p) => p >= low && p <= high).length
		return h.div.attrs(sx(styles.panel)).children(
			Slider(h, {
				key: "price",
				label: "Price per night",
				value: [low, high],
				min: 0,
				max: 500,
				step: 10,
				minStepsBetween: 2,
				format: (n) => (n === 500 ? "$500+" : money.format(n)),
				onMove: ([lo, hi]) => Message.MovedPrice({ low: lo, high: hi }),
			}),
			Slider(h, {
				key: "guests",
				label: "Guests",
				value: guests,
				min: 1,
				max: 8,
				marks: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ value: n, label: n === 8 ? "8+" : String(n) })),
				format: (n) => formatCount(n, "guest"),
				onMove: (value) => Message.MovedGuests({ guests: value }),
			}),
			h.p.attrs({ role: "status", ...sx(styles.results) }).children(`${formatCount(found, "stay")} match`),
		)
	},
})

export const example = { title: "Filters" }
