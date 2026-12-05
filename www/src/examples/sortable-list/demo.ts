import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { moveItem, SortableList } from "../../../../src/SortableList.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 30rem)" } })

const Goal = Schema.Struct({ id: Schema.String, title: Schema.String, owner: Schema.String, points: Schema.Number })
const Message = UiSchema.TaggedEnum({ Reordered: { from: Schema.Number, to: Schema.Number } })

// a quarter's priorities, ranked: drag a grip, or press it and use the arrow keys
export const QuarterPriorities = Html.component({
	name: "QuarterPriorities",
	model: Schema.Struct({ goals: Schema.Array(Goal) }),
	message: Message,
}).make({
	init: () => ({
		goals: [
			{ id: "sso", title: "SAML single sign-on", owner: "Platform", points: 13 },
			{ id: "usage", title: "Usage-based billing", owner: "Billing", points: 21 },
			{ id: "mobile", title: "Offline mode on mobile", owner: "Mobile", points: 8 },
			{ id: "audit", title: "Audit log export", owner: "Platform", points: 5 },
			{ id: "ai", title: "Summaries in the inbox", owner: "AI", points: 8 },
		],
	}),
	update: { Reordered: ($, { from, to }) => $.evolve({ goals: (g) => moveItem(g, from, to) }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			SortableList(h, {
				label: "Q1 priorities",
				numbered: true,
				items: model.goals.map((g) => ({ id: g.id, label: g.title, description: g.owner, meta: `${g.points} pts` })),
				onReorder: (from, to) => Message.Reordered({ from, to }),
			}),
		),
})

export const example = { title: "Ranked priorities" }
