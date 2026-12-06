import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Checkbox } from "../../../../src/Checkbox.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, longTitle } from "../_shared/worst-data.ts"

// a narrow column: a label that wraps over lines, a German compound and an address with nowhere to
// break, a mixed box over 1,284 items, emoji, Chinese, Arabic, and a box with no visible label
const styles = stylex.create({
	column: { display: "grid", gap: space.md, inlineSize: "min(100%, 240px)" },
})

const boxes = [
	{ key: "long", label: longTitle },
	{ key: "german", label: germanLabel },
	{ key: "email", label: `Send a copy to ${longEmail}` },
	{ key: "emoji", label: "🔔 Notify me" },
	{ key: "cjk", label: "记住我" },
	{ key: "rtl", label: "أوافق على الشروط" },
] as const

const Message = UiSchema.TaggedEnum({ Toggled: { key: Schema.String, checked: Schema.Boolean }, ToggledAll: { checked: Schema.Boolean } })

export const CheckboxWorstCase = Html.component({
	name: "CheckboxWorstCase",
	model: Schema.Struct({ checked: Schema.Array(Schema.String), all: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ checked: ["long", "cjk"], all: false }),
	update: {
		Toggled: ($, { key, checked }) => $.evolve({ checked: (c) => (checked ? [...c, key] : c.filter((k) => k !== key)) }),
		ToggledAll: ($, { checked }) => $.evolve({ all: checked }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.column)).children(
			Checkbox(h, { key: "all", checked: model.all, indeterminate: !model.all, label: "Select all 1,284 invoices", onToggle: (checked) => Message.ToggledAll({ checked }) }),
			...boxes.map(({ key, label }) =>
				Checkbox(h, { key, checked: model.checked.includes(key), label, onToggle: (checked) => Message.Toggled({ key, checked }) })),
			Checkbox(h, { key: "bare", checked: model.checked.includes("bare"), ariaLabel: "Select the row", onToggle: (checked) => Message.Toggled({ key: "bare", checked }) }),
		),
})

export const example = { title: "Worst case" }
