import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Slider } from "../../../../src/Slider.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"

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
})

const yen = new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" })
const arabic = new Intl.NumberFormat("ar-EG")

const Message = UiSchema.TaggedEnum({
	MovedBudget: { low: Schema.Number, high: Schema.Number },
	MovedRetention: { days: Schema.Number },
	MovedRtl: { value: Schema.Number },
})

// a range of long money values with both thumbs together, a long label with crowded marks, Arabic digits right to left
export const SliderWorstCase = Html.component({
	name: "SliderWorstCase",
	model: Schema.Struct({ low: Schema.Number, high: Schema.Number, days: Schema.Number, rtl: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ low: 98_000_000, high: 98_000_000, days: 3650, rtl: 1284 }),
	update: {
		MovedBudget: ($, { low, high }) => $.evolve({ low, high }),
		MovedRetention: ($, { days }) => $.evolve({ days }),
		MovedRtl: ($, { value }) => $.evolve({ rtl: value }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.panel)).children(
			Slider(h, {
				key: "budget",
				label: "Contract value",
				value: [model.low, model.high],
				min: 0,
				max: 100_000_000,
				step: 1_000_000,
				format: (n) => yen.format(n),
				onMove: ([low, high]) => Message.MovedBudget({ low, high }),
			}),
			Slider(h, {
				key: "retention",
				label: "Keep deleted conversations, attachments and audit history for",
				value: model.days,
				min: 1,
				max: 3650,
				marks: [
					{ value: 1, label: "1 day" },
					{ value: 7, label: "1 week" },
					{ value: 30, label: "1 month" },
					{ value: 365, label: "1 year" },
					{ value: 1825, label: "5 years" },
					{ value: 3650, label: "10 years (maximum)" },
				],
				format: (n) => `${n.toLocaleString("en-US")} ${n === 1 ? "day" : "days"}`,
				onMove: (days) => Message.MovedRetention({ days }),
			}),
			h.div.attrs({ dir: "rtl" }).children(
				Slider(h, {
					key: "rtl",
					label: "الحد الأقصى للمقاعد",
					value: model.rtl,
					min: 0,
					max: 10_000,
					step: 1,
					marks: [{ value: 0, label: arabic.format(0) }, { value: 10_000, label: arabic.format(10_000) }],
					format: (n) => arabic.format(n),
					onMove: (value) => Message.MovedRtl({ value }),
				}),
			),
		),
})

export const example = { title: "Worst case" }
