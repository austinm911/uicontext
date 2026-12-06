import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { sx } from "../../../../src/Sx.ts"
import { TagInput } from "../../../../src/TagInput.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 28rem)" } })

const labels = ["bug", "billing", "checkout", "design", "docs", "mobile", "performance", "regression", "security", "tablet"]

const Message = UiSchema.TaggedEnum({ RequestedLabels: { tags: Schema.Array(Schema.String) } })

// an issue's labels: pick the workspace's own, or type a new one
export const IssueLabels = Html.component({
	name: "IssueLabels",
	model: Schema.Struct({ labels: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ labels: ["bug", "checkout"] }),
	update: { RequestedLabels: ($, { tags }) => $.evolve({ labels: tags }) },
	view: (h, { labels: chosen }) =>
		h.div.attrs(sx(styles.wrap)).children(
			TagInput(h, {
				props: { label: "Labels", tags: chosen, suggestions: labels, placeholder: "Add a label", max: 6, description: "Enter or a comma adds one. Paste a list to add several." },
				onEmit: { RequestedChange: ({ tags }) => Message.RequestedLabels({ tags }) },
			}),
		),
})

export const example = { title: "Labels" }
