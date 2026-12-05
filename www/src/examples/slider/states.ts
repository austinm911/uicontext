import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Slider } from "../../../../src/Slider.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ stack: { display: "grid", gap: space.xxl, inlineSize: "min(100%, 24rem)" } })

const compact = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 })

const Message = UiSchema.TaggedEnum({ MovedBudget: { low: Schema.Number, high: Schema.Number } })

export const SliderStates = Html.component({
	name: "SliderStates",
	model: Schema.Struct({ low: Schema.Number, high: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ low: 250000, high: 4500000 }),
	update: { MovedBudget: ($, { low, high }) => $.evolve({ low, high }) },
	view: (h, { low, high }) =>
		h.div.attrs(sx(styles.stack)).children(
			// big numbers stay short in the bubble and beside the label
			Slider(h, {
				key: "budget",
				label: "Annual contract value for enterprise accounts in the EMEA region",
				value: [low, high],
				min: 0,
				max: 10000000,
				step: 50000,
				format: (n) => compact.format(n),
				onMove: ([lo, hi]) => Message.MovedBudget({ low: lo, high: hi }),
			}),
			Slider(h, {
				key: "seats",
				label: "Seats (set by your plan)",
				value: 25,
				max: 50,
				disabled: true,
				onMove: () => Message.MovedBudget({ low, high }),
			}),
		),
})

export const example = {
	title: "Long labels, big numbers, disabled",
	order: 2,
}
