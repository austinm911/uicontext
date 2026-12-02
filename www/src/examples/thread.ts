import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Stream } from "../../../src/kit/Stream.ts"
import { ThreadMessage, ThreadView } from "../../../src/kit/Thread.ts"
import { sx } from "../../../src/Sx.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 36rem)" },
})

const ada = { id: "ada", name: "Ada Lovelace" }
const scout = { id: "scout", name: "Scout", agent: true }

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
			{ id: "m1", author: ada, at: "9:41 AM", text: "Why are sign-in links expiring before the email arrives?" },
			{
				id: "m2",
				author: scout,
				at: "9:42 AM",
				onBehalfOf: "Ada",
				text: "Links last **10 minutes**, but the mail queue has been taking up to 14. I checked the last 200 sends: 31 arrived after their link expired.",
			},
			{ id: "m3", author: ada, at: "9:44 AM", text: "Can you draft a fix that keeps links valid for 30 minutes?" },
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
					messages: messages.map((m) => ({
						...m,
						actions: [
							{ id: "copy", label: "Copy", consequential: false },
							...(m.author.id === ada.id ? [{ id: "delete", label: "Delete", tone: "danger" as const }] : []),
						],
					})),
					pendingAuthor: replying ? scout : undefined,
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
