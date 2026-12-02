import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Approval } from "../../../src/kit/Approval.ts"
import { ThreadViewWithBodies } from "../../../src/kit/Thread.ts"
import { sx } from "../../../src/Sx.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 36rem)" },
})

const ada = { id: "ada", name: "Ada Lovelace" }
const scout = { id: "scout", name: "Scout", agent: true }
const messages = [
	{ id: "m1", author: ada, at: "9:41 AM", text: "Email the conference receipt to finance so they can expense it." },
	{ id: "m2", author: scout, at: "9:42 AM", onBehalfOf: "Ada", text: "Found it in your inbox: the 2-day pass, **$749**. Here's the email I'll send." },
	{ id: "m3", author: scout, at: "9:42 AM", onBehalfOf: "Ada", text: "" },
]

const Message = UiSchema.TaggedEnum({ ChoseSend: { choice: Schema.String } })

export const ThreadWithApproval = Html.component({
	name: "ThreadWithApproval",
	model: Schema.Struct({ choice: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ choice: null }),
	update: { ChoseSend: ($, { choice }) => $.evolve({ choice }) },
	view: (h, { choice }) =>
		h.div.attrs(sx(styles.frame)).children(
			ThreadViewWithBodies(h, {
				props: { label: "Expenses", me: ada.id, messages },
				onEmit: { RequestedAction: () => undefined },
				// the agent's last message is an approval; the others render their text
				renderBody: (message) =>
					message.id !== "m3" ? undefined : Approval(h, {
						key: message.id,
						props: {
							id: "email-finance",
							title: "Send this email to finance@example.com",
							fields: [
								{ label: "Subject", value: "Conference pass receipt, $749" },
								{ label: "Attachment", value: "receipt-2026.pdf" },
							],
							digest: "email:finance@example.com:7f3a",
							requester: scout,
							choices: [
								{ id: "not-now", label: "Not now" },
								{ id: "send", label: "Send", primary: true },
							],
							canAnswer: true,
							state: choice === null ? { _tag: "Pending" } : { _tag: "Answered", choice, by: "Ada", at: "just now" },
						},
						onEmit: { Chose: ({ choice }) => Message.ChoseSend({ choice }) },
					}),
			}),
		),
})
