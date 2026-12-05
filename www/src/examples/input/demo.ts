import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { FormField, Input, Select, Textarea } from "../../../../src/FormControls.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	form: { display: "grid", gap: space.xl, inlineSize: "min(100%, 24rem)", justifyItems: "start" },
	field: { justifySelf: "stretch" },
})

const Message = UiSchema.TaggedEnum({
	UpdatedName: { name: Schema.String },
	Submitted: {},
})

export const NewProjectForm = Html.component({
	name: "NewProjectForm",
	model: Schema.Struct({ name: Schema.String, tried: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ name: "", tried: false }),
	update: {
		UpdatedName: ($, { name }) => $.evolve({ name }),
		Submitted: ($) => $.evolve({ tried: true }),
	},
	view: (h, { name, tried }) => {
		const error = tried && name.trim().length < 2 ? "Give the project a name of at least two letters." : undefined
		return h.form.attrs({ novalidate: "", ...sx(styles.form) }).on("submit", Message.Submitted()).children(
			FormField(h, { id: "project-name", label: "Name", style: styles.field, ...(error === undefined ? {} : { error }) }, (attrs) =>
				Input(h, { invalid: error !== undefined })
					.attrs({ ...attrs, placeholder: "Website refresh", autocomplete: "off" })
					.value(name)
					.on("input", ({ value }) => Message.UpdatedName({ name: value }))),
			FormField(h, { id: "project-access", label: "Who can see it", description: "You can change this later.", style: styles.field }, (attrs) =>
				Select(h).attrs(attrs).children(
					h.option.attr("value", "team").children("Everyone on the team"),
					h.option.attr("value", "private").children("Only people I invite"),
				)),
			FormField(h, { id: "project-summary", label: "Summary", style: styles.field }, (attrs) =>
				Textarea(h).attrs({ ...attrs, rows: "3", placeholder: "What is this project for?" })),
			Button(h, { tone: "primary", type: "submit" }).children("Create project"),
		)
	},
})

export const example = { title: "A new project form", uses: "button" }
