import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Comments, CommentThread } from "../../../../src/kit/Comments.ts"
import { sx } from "../../../../src/Sx.ts"
import { ada, ben, members, mira, now } from "../_shared/team.ts"

// A page's side panel: each discussion quotes the sentence it's about. Resolve one to tuck it away;
// "Show 1 resolved" brings resolved ones back to reopen. One box per discussion; no new thread here,
// because a new one starts from a selection in the page.

const styles = stylex.create({ panel: { inlineSize: "min(100%, 24rem)" } })

const threads: ReadonlyArray<CommentThread> = [
	{
		id: "q1",
		quote: "Retries reuse the first attempt's idempotency key.",
		comments: [
			{ id: "q1a", actor: mira, body: "Should the key include the attempt number, or a fresh UUID?", at: "2026-12-01T10:12:00Z" },
			{ id: "q1b", actor: ben, body: "Attempt number. Support can then match retries to the first charge.", at: "2026-12-01T10:30:00Z" },
		],
	},
	{
		id: "q2",
		quote: "Roll out to 10% of EU workspaces first.",
		comments: [{ id: "q2a", actor: ada, body: "10% feels slow. Can we start at 25%?", at: "2026-12-01T11:02:00Z", mine: true }],
	},
	{
		id: "q3",
		quote: "Owner: Payments",
		resolved: true,
		comments: [{ id: "q3a", actor: ben, body: "Payments confirmed in standup.", at: "2026-11-30T09:20:00Z" }],
	},
]

const Message = UiSchema.TaggedEnum({ RequestedResolve: { thread: Schema.String, resolved: Schema.Boolean } })

export const DiscussionPanel = Html.component({
	name: "DiscussionPanel",
	model: Schema.Struct({ threads: Schema.Array(CommentThread) }),
	message: Message,
}).make({
	init: () => ({ threads }),
	update: {
		RequestedResolve: ($, { thread, resolved }) => $.evolve({ threads: (all) => all.map((t) => (t.id === thread ? { ...t, resolved } : t)) }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.panel)).children(
			Comments(h, {
				props: {
					label: "Discussions on this page",
					agentId: "comments-inline",
					threads: model.threads,
					me: ada,
					mentionables: members,
					newThread: false,
					can: ["comment", "resolve"],
					empty: "Select text in the page and choose Comment to start one.",
					now,
				},
				onEmit: {
					RequestedPost: () => undefined,
					RequestedEdit: () => undefined,
					RequestedDelete: () => undefined,
					RequestedResolve: (e) => Message.RequestedResolve(e),
					RequestedReaction: () => undefined,
					RequestedStop: () => undefined,
				},
			}),
		),
})

export const example = {
	title: "Discussions on a page",
	description: "Each thread quotes the text it's about; resolving tucks it under \"Show 1 resolved\", where it can be reopened.",
	order: 1,
}
