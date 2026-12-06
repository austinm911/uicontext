import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { RadioGroup } from "../../../../src/RadioGroup.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, longTitle } from "../_shared/worst-case.ts"

// a narrow column with nothing picked yet: a label that wraps, a German compound and an address with
// nowhere to break, a huge price, emoji, Chinese, Arabic, one letter, and a disabled option
const styles = stylex.create({
	column: { display: "grid", gap: space.md, inlineSize: "min(100%, 260px)" },
})

const options = [
	{ value: "long", label: longTitle, description: "Applies to every invoice issued since January 1, 1999." },
	{ value: "german", label: germanLabel, description: `Antworten gehen an ${longEmail}.` },
	{ value: "price", label: "Enterprise", description: "$1,284,000.00 a year, billed annually.", disabled: true },
	{ value: "emoji", label: "🚀 Fast" },
	{ value: "cjk", label: "标准配送", description: "3 至 5 个工作日" },
	{ value: "rtl", label: "الشحن السريع", description: "يصل غدًا" },
	{ value: "one", label: "A" },
]

const Message = UiSchema.TaggedEnum({ Picked: { value: Schema.String } })

export const RadioGroupWorstCase = Html.component({
	name: "RadioGroupWorstCase",
	model: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ value: null }),
	update: { Picked: ($, { value }) => $.evolve({ value }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.column)).children(
			RadioGroup(h, {
				id: "radio-worst",
				label: "Billing option for the Northwind Industries Holdings workspace",
				value: model.value,
				options,
				name: "billing",
				onChange: (value) => Message.Picked({ value }),
			}),
		),
})

export const example = { title: "Worst case" }
