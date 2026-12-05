import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { FormField, Input } from "../../../../src/FormControls.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	form: { display: "grid", gap: space.xl, inlineSize: "min(100%, 22rem)" },
})

const Message = UiSchema.TaggedEnum({ ChangedHandle: { handle: Schema.String } })

/** The app's rule for a handle, checked as the person types. */
const problemWith = (handle: string): string | undefined =>
	handle === "" ? "Choose a handle."
		: /\s/u.test(handle) ? "A handle can't have spaces."
		: handle.length < 3 ? "Use at least three characters."
		: undefined

export const HandleField = Html.component({
	name: "HandleField",
	model: Schema.Struct({ handle: Schema.String }),
	message: Message,
}).make({
	init: () => ({ handle: "maya chen" }),
	update: { ChangedHandle: ($, { handle }) => $.evolve({ handle }) },
	view: (h, { handle }) => {
		const error = problemWith(handle)
		return h.div.attrs(sx(styles.form)).children(
			// the hint and the error both describe the input, so a screen reader reads them with it
			FormField(h, { id: "profile-handle", label: "Handle", description: "Teammates mention you with @handle.", ...(error === undefined ? {} : { error }) }, (attrs) =>
				Input(h, { invalid: error !== undefined })
					.attrs({ ...attrs, autocomplete: "off", spellcheck: "false" })
					.value(handle)
					.on("input", ({ value }) => Message.ChangedHandle({ handle: value }))),
		)
	},
})

export const example = {
	title: "With a hint and an error",
	description: "The hint stays when an error appears. The input is marked invalid, and both are read with it.",
	order: 1,
}
