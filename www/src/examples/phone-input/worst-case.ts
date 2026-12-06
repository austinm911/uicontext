import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { FormField } from "../../../../src/FormControls.ts"
import { PhoneInput } from "../../../../src/PhoneInput.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ form: { display: "grid", gap: space.lg, inlineSize: "min(100%, 24rem)" } })

const Message = UiSchema.TaggedEnum({ ChangedPhone: { key: Schema.String, value: Schema.String, valid: Schema.Boolean } })

const cases = [
	// Austria's longest numbers: 12 digits after the code
	{ key: "long", label: "Office line with extension", value: "+43664123456789", country: "AT", locale: undefined },
	// more digits than the country's numbers have, so they run past the pattern
	{ key: "over", label: "Mobile", value: "+4477009001234567", country: "GB", locale: undefined },
	// country names in Arabic, the number still left to right
	{ key: "rtl", label: "رقم الجوال", value: "+966501234567", country: "SA", locale: "ar" },
	{ key: "empty", label: "Emergency contact (a backup number someone else can answer)", value: "", country: "LB", locale: undefined },
]

// a 12-digit number, too many digits, Arabic names, an empty field with a long label
export const PhoneInputWorstCase = Html.component({
	name: "PhoneInputWorstCase",
	model: Schema.Struct({ values: Schema.Record(Schema.String, Schema.String), valid: Schema.Record(Schema.String, Schema.Boolean) }),
	message: Message,
}).make({
	init: () => ({ values: Object.fromEntries(cases.map((c) => [c.key, c.value])), valid: {} }),
	update: {
		ChangedPhone: ($, { key, value, valid }) => $.evolve({ values: { ...$.model.values, [key]: value }, valid: { ...$.model.valid, [key]: valid } }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.form)).children(
			cases.map((c) => {
				const value = model.values[c.key] ?? ""
				const error = model.valid[c.key] === false && value !== "" ? "That number is too short or too long for its country." : undefined
				return h.div.key(c.key).children(
					FormField(h, { id: `worst-${c.key}`, label: c.label, ...(error === undefined ? {} : { error }) }, (field) =>
						PhoneInput(h, {
							key: c.key,
							props: { field, value, country: c.country, ...(c.locale === undefined ? {} : { locale: c.locale }) },
							onEmit: { RequestedChange: ({ value: next, valid }) => Message.ChangedPhone({ key: c.key, value: next, valid }) },
						})),
				)
			}),
		),
})

export const example = { title: "Worst case" }
