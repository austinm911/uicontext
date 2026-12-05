import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { CheckboxGroup } from "../../../../src/CheckboxGroup.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 28rem)" } })

const Message = UiSchema.TaggedEnum({ Changed: { topics: Schema.Array(Schema.String) } })

const topics = [
	{ value: "mentions", label: "Mentions", description: "Someone @mentions you or your team" },
	{ value: "assigned", label: "Assigned to me", description: "An issue or review is given to you" },
	{ value: "comments", label: "Comments on my issues" },
	{ value: "weekly", label: "Weekly summary", description: "Every Monday at 9:00" },
	{ value: "security", label: "Security alerts", description: "Always on for admins", disabled: true },
]

// a profile's email settings: an "All" checkbox that shows a dash while some are on
export const EmailSettings = Html.component({
	name: "EmailSettings",
	model: Schema.Struct({ topics: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ topics: ["mentions", "assigned", "security"] }),
	update: { Changed: ($, { topics }) => $.evolve({ topics }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			CheckboxGroup(h, {
				id: "email",
				legend: "Email me about",
				options: topics,
				value: model.topics,
				all: "Everything",
				name: "email",
				onChange: (next) => Message.Changed({ topics: next }),
			}),
		),
})

export const example = { title: "Email settings" }
