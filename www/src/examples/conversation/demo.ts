import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { Stream } from "../../../../src/kit/Stream.ts"
import { ConversationMessage, ConversationView } from "../../../../src/kit/Conversation.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 36rem)" },
})

const ada: Actor = { id: "ada", name: "Ada Lovelace", kind: "person" }
const scout: Actor = { id: "scout", name: "Scout", kind: "agent" }

const Message = UiSchema.TaggedEnum({
	RequestedMessageAction: { message: Schema.String, action: Schema.String, body: Schema.optional(Schema.String) },
	ClickedStop: {},
	ClickedRetry: {},
})

export const IssueConversation = Html.component({
	name: "IssueConversation",
	model: Schema.Struct({ messages: Schema.Array(ConversationMessage), reply: Schema.Literals(["streaming", "stopped"]) }),
	message: Message,
}).make({
	init: () => ({
		reply: "streaming" as const,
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
		// the thread copies on its own; the app deletes, and stores an edit's new body
		RequestedMessageAction: ($, { message, action, body }) =>
			action === "delete"
				? $.evolve({ messages: (all) => all.filter((m) => m.id !== message) })
				: action === "edit" && body !== undefined
					? $.evolve({ messages: (all) => all.map((m) => (m.id === message ? { ...m, body } : m)) })
					: $.model,
		// a stopped reply keeps what it wrote, and can run again
		ClickedStop: ($) => $.evolve({ reply: "stopped" }),
		ClickedRetry: ($) => $.evolve({ reply: "streaming" }),
	},
	view: (h, { messages, reply }) =>
		h.div.attrs(sx(styles.frame)).children(
			ConversationView(h, {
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
					pendingActor: scout,
				},
				onEmit: { RequestedAction: (e) => Message.RequestedMessageAction(e) },
				slots: {
					pending: Stream(h, {
						status: reply,
						text: "On it. I'll change `LINK_TTL` to 30 minutes and add a test for a slow queue",
						...(reply === "streaming" ? { onStop: Message.ClickedStop() } : { onRetry: Message.ClickedRetry() }),
					}),
				},
			}),
		),
})

export const example = { title: "Replying" }
