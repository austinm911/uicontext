import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Autocomplete } from "../../../../src/Autocomplete.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 22rem)" } })

const titles = [
	"Product designer",
	"Product manager",
	"Product marketing manager",
	"Software engineer",
	"Senior software engineer",
	"Staff engineer",
	"Engineering manager",
	"Data analyst",
	"Data scientist",
	"Customer success manager",
	"Support engineer",
	"Account executive",
].map((label) => ({ value: label, label }))

const Message = UiSchema.TaggedEnum({ UpdatedTitle: { value: Schema.String } })

// a profile's job title: suggestions from titles people use, but any title is fine
export const JobTitle = Html.component({
	name: "JobTitle",
	model: Schema.Struct({ title: Schema.String }),
	message: Message,
}).make({
	init: () => ({ title: "" }),
	update: { UpdatedTitle: ($, { value }) => $.evolve({ title: value }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			Autocomplete(h, {
				key: "title",
				props: { label: "Job title", value: model.title, suggestions: titles, placeholder: "e.g. Product designer", name: "title", autocomplete: "organization-title" },
				onEmit: { RequestedChange: ({ value }) => Message.UpdatedTitle({ value }) },
			}),
		),
})

export const example = { title: "A job title" }
