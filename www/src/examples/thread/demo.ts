import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { Stream } from "../../../../src/kit/Stream.ts"
import { ThreadMessage, ThreadView } from "../../../../src/kit/Thread.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 36rem)" },
})

const ada: Actor = { id: "ada", name: "Ada Lovelace", kind: "person" }
const scout: Actor = { id: "scout", name: "Scout", kind: "agent" }

const Message = UiSchema.TaggedEnum({
	RequestedMessageAction: { message: Schema.String, action: Schema.String },
	ClickedStop: {},
})

export const IssueThread = Html.component({
	name: "IssueThread",
	model: Schema.Struct({ messages: Schema.Array(ThreadMessage), replying: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({
		replying: true,
		messages: [
			{ id: "m1", actor: ada, at: "2026-12-01T09:41:00Z", body: "Why are sign-in links expiring before the email arrives?" },
			{ id: "m1b", actor: ada, at: "2026-12-01T09:41:30Z", body: "Support has 12 tickets about it since Friday." },
			{
				id: "m2",
				actor: scout,
				onBehalfOf: ada,
				at: "2026-12-01T09:42:00Z",
				body: "Links last **10 minutes**, but the mail queue has been taking up to 14. I checked the last 200 sends: 31 arrived after their link expired.",
				// the agent's reasoning folds into "Thought for 9s"
				reasoning: { seconds: 9, text: "Compare each sign-in email's send time with its delivery time, for the last 200 sends." },
			},
			{ id: "m3", actor: ada, at: "2026-12-01T09:44:00Z", body: "Can you draft a fix that keeps links valid for 30 minutes?" },
		],
	}),
	update: {
		// Copy is the app's business (the clipboard); Delete takes the message out
		RequestedMessageAction: ($, { message, action }) =>
			action === "delete" ? $.evolve({ messages: (all) => all.filter((m) => m.id !== message) }) : $.model,
		ClickedStop: ($) => $.evolve({ replying: false }),
	},
	view: (h, { messages, replying }) =>
		h.div.attrs(sx(styles.frame)).children(
			ThreadView(h, {
				props: {
					label: "ENG-142 discussion",
					me: ada.id,
					timeZone: "UTC",
					messages: messages.map((m) => ({
						...m,
						// known ids (copy, react, retry, edit, delete) show as icon buttons
						actions: [
							{ id: "copy", label: "Copy", consequential: false },
							{ id: "react", label: "Add a reaction", consequential: false },
							...(m.actor.id === scout.id ? [{ id: "retry", label: "Retry" }] : []),
							...(m.actor.id === ada.id ? [{ id: "edit", label: "Edit" }, { id: "delete", label: "Delete", tone: "danger" as const }] : []),
						],
					})),
					pendingActor: replying ? scout : undefined,
				},
				onEmit: { RequestedAction: ({ message, action }) => Message.RequestedMessageAction({ message, action }) },
				slots: {
					pending: Stream(h, {
						status: "streaming",
						text: "On it. I'll change `LINK_TTL` to 30 minutes and add a test for a slow queue",
						onStop: Message.ClickedStop(),
					}),
				},
			}),
		),
})

export const example = { title: "Replying" }
