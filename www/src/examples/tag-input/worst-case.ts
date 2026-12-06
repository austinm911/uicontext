import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { sx } from "../../../../src/Sx.ts"
import { TagInput } from "../../../../src/TagInput.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail } from "../_shared/worst-data.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xl, inlineSize: "min(100%, 28rem)" } })

const Message = UiSchema.TaggedEnum({
	RequestedLabels: { tags: Schema.Array(Schema.String) },
	RequestedInvites: { tags: Schema.Array(Schema.String) },
})

const suggestions = [germanLabel, "needs-reproduction-steps-from-customer", "🐛 bug", "設計", "تصميم", "a"]

// a label with no space to break at, emoji, Chinese and Arabic, one letter, a full field; an address with nowhere to break
export const TagInputWorstCase = Html.component({
	name: "TagInputWorstCase",
	model: Schema.Struct({ labels: Schema.Array(Schema.String), invites: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({
		labels: [germanLabel, "🐛 bug", "設計", "تصميم", "a", "needs-reproduction-steps-from-customer", "p0", "regression"],
		invites: [longEmail, "j@x.io"],
	}),
	update: {
		RequestedLabels: ($, { tags }) => $.evolve({ labels: tags }),
		RequestedInvites: ($, { tags }) => $.evolve({ invites: tags }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			TagInput(h, {
				props: { label: "Labels", tags: model.labels, suggestions, max: 8, placeholder: "Add a label", description: "Up to 8 labels." },
				onEmit: { RequestedChange: ({ tags }) => Message.RequestedLabels({ tags }) },
			}),
			TagInput(h, {
				props: { label: "Invite by email", tags: model.invites, kind: "email", placeholder: "name@example.com" },
				onEmit: { RequestedChange: ({ tags }) => Message.RequestedInvites({ tags }) },
			}),
		),
})

export const example = { title: "Worst case" }
