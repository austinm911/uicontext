import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { SwipeItem, SwipeList } from "../../../../src/SwipeList.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 26rem)" } })

const Message = UiSchema.TaggedEnum({ Acted: { id: Schema.String, action: Schema.String } })

// on-call alerts: swipe left to resolve, right to snooze an hour
export const OnCallAlerts = Html.component({
	name: "OnCallAlerts",
	model: Schema.Struct({ items: Schema.Array(SwipeItem) }),
	message: Message,
}).make({
	init: () => ({
		items: [
			{ id: "a1", title: "p95 latency over 400 ms", description: "checkout-api · eu-west-1", meta: "2m", unread: true },
			{ id: "a2", title: "Disk 91% full", description: "postgres-primary", meta: "14m", unread: true },
			{ id: "a3", title: "Queue backlog over 10,000", description: "email-worker", meta: "1h" },
		],
	}),
	update: {
		Acted: ($, { id, action }) =>
			action === "resolve"
				? $.evolve({ items: (items) => items.filter((i) => i.id !== id) })
				: $.evolve({ items: (items) => items.map((i) => (i.id === id ? { ...i, meta: "Snoozed 1h", unread: false } : i)) }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			SwipeList(h, {
				key: "alerts",
				props: {
					label: "Alerts",
					items: model.items,
					left: { id: "resolve", label: "Resolve", tone: "success", removes: true },
					right: { id: "snooze", label: "Snooze 1h", tone: "warning" },
					empty: "No open alerts.",
				},
				onEmit: { Acted: ({ id, action }) => Message.Acted({ id, action }) },
			}),
		),
})

export const example = {
	title: "Resolve or snooze",
	description: "An action with `removes` slides the row away for good; one without slides back once the app updates the row.",
	order: 1,
}
