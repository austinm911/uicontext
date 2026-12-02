import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Activity, ActivityEntry } from "../../../../src/kit/Activity.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { ada, now } from "../_shared/team.ts"
import { history } from "./history.ts"

// An issue's history, by day. Restoring a version asks the app; here it records a new entry.

const styles = stylex.create({
	frame: { display: "grid", gap: space.md, inlineSize: "min(100%, 36rem)" },
})

const Message = UiSchema.TaggedEnum({ RequestedRestore: { entry: Schema.String } })

export const IssueHistory = Html.component({
	name: "IssueHistory",
	model: Schema.Struct({ entries: Schema.Array(ActivityEntry) }),
	message: Message,
}).make({
	init: () => ({ entries: history }),
	update: {
		RequestedRestore: ($, { entry }) =>
			$.evolve({
				entries: (all) => [
					...all,
					{ id: `restored-${entry}`, actor: ada, action: "restored an earlier description", at: now },
				],
			}),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			Activity(h, {
				props: { label: "Activity on PAY-412", agentId: "activity-demo", entries: model.entries, now },
				onEmit: { RequestedRestore: ({ entry }) => Message.RequestedRestore({ entry }) },
			}),
		),
})

export const example = { title: "An issue's history" }
