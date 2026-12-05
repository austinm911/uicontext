import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { FormField } from "../../../../src/FormControls.ts"
import { RadioGroup } from "../../../../src/RadioGroup.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	form: { display: "grid", gap: space.xl, justifyItems: "start" },
})

const Message = UiSchema.TaggedEnum({ PickedVisibility: { value: Schema.String }, Submitted: {} })

export const ProjectVisibility = Html.component({
	name: "ProjectVisibility",
	model: Schema.Struct({ visibility: Schema.NullOr(Schema.String), tried: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ visibility: null, tried: false }),
	update: {
		PickedVisibility: ($, { value }) => $.evolve({ visibility: value }),
		Submitted: ($) => $.evolve({ tried: true }),
	},
	view: (h, { visibility, tried }) =>
		h.form.attrs({ novalidate: "", ...sx(styles.form) }).on("submit", Message.Submitted()).children(
			FormField(
				h,
				{
					id: "project-visibility",
					label: "Who can see this project?",
					group: true,
					...(tried && visibility === null ? { error: "Choose who can see it." } : { description: "You can change this later." }),
				},
				(field) =>
					RadioGroup(h, {
						id: field.id,
						value: visibility,
						options: [
							{ value: "team", label: "Everyone on the team" },
							{ value: "private", label: "Only people I invite" },
						],
						required: true,
						field,
						onChange: (value) => Message.PickedVisibility({ value }),
					}),
			),
			Button(h, { tone: "primary", type: "submit" }).children("Create project"),
		),
})

export const example = {
	title: "Nothing picked yet",
	description: "With `value: null` no option is picked. Inside a `FormField` with `group: true`, the label names the group and the error marks every option.",
	order: 1,
	uses: "button",
}
