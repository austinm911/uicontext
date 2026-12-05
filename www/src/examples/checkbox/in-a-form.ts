import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { Checkbox } from "../../../../src/Checkbox.ts"
import { FormField } from "../../../../src/FormControls.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	form: { display: "grid", gap: space.xl, justifyItems: "start", inlineSize: "min(100%, 26rem)" },
})

const Message = UiSchema.TaggedEnum({ ToggledTerms: { checked: Schema.Boolean }, Submitted: {} })

export const TermsField = Html.component({
	name: "TermsField",
	model: Schema.Struct({ terms: Schema.Boolean, tried: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ terms: false, tried: false }),
	update: {
		ToggledTerms: ($, { checked }) => $.evolve({ terms: checked }),
		Submitted: ($) => $.evolve({ tried: true }),
	},
	view: (h, { terms, tried }) =>
		h.form.attrs({ novalidate: "", ...sx(styles.form) }).on("submit", Message.Submitted()).children(
			// the field's label names the box, and its description and error are read with it
			FormField(
				h,
				{
					id: "signup-terms",
					label: "I accept the terms of service",
					description: "You can read them any time in Settings.",
					layout: "inline",
					...(tried && !terms ? { error: "Accept the terms to create the workspace." } : {}),
				},
				(field) => Checkbox(h, { checked: terms, required: true, name: "terms", field, onToggle: (checked) => Message.ToggledTerms({ checked }) }),
			),
			Button(h, { tone: "primary", type: "submit" }).children("Create workspace"),
		),
})

export const example = {
	title: "In a form",
	description: "Inside a `FormField`, the label, description and error are wired to the box. Submit without ticking it to see the error.",
	order: 1,
	uses: "button",
}
