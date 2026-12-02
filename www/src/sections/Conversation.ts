import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Approval } from "../../../src/kit/Approval.ts"
import { Ask } from "../../../src/kit/Ask.ts"
import { Composer } from "../../../src/kit/Composer.ts"
import { ConversationViewport } from "../../../src/kit/ConversationViewport.ts"
import { Checklist, Steps } from "../../../src/kit/Steps.ts"
import { Stream } from "../../../src/kit/Stream.ts"
import { type MessageAction, ThreadMessage, ThreadView } from "../../../src/kit/Thread.ts"
import type { Actor } from "../../../src/domain/Actor.ts"
import { Outcome } from "../../../src/domain/Outcome.ts"
import { sx } from "../../../src/Sx.ts"
import { gallery, Section } from "../Section.ts"

// The agent conversation kit together: a thread, a streaming reply with stop, steps, a plan, a
// question, an approval, and the composer.

const Message = UiSchema.TaggedEnum({
	Sent: { text: Schema.String, request: Schema.optional(Schema.String) },
	ToggledRefusal: {},
	ClickedStop: {},
	Chose: { choice: Schema.String },
	Answered: { value: Schema.String },
	RequestedAction: { message: Schema.String, action: Schema.String },
})

// each message's actions: anyone may copy; Ada may delete her own
const actionsFor = (actorId: string): ReadonlyArray<MessageAction> => [
	{ id: "copy", label: "Copy", consequential: false },
	...(actorId === "u1" ? [{ id: "delete", label: "Delete", tone: "danger" as const }] : []),
]

const me: Actor = { id: "u1", name: "Ada Lovelace", kind: "person" }
const agent: Actor = { id: "a1", name: "Scout", kind: "agent" }
// the gallery's messages are on one morning; times are ISO and the thread formats them
const at = (minute: number) => `2026-03-12T09:${String(minute).padStart(2, "0")}:00`
const titles: Readonly<Record<string, string>> = {
	thread: "Conversation",
	"conversation-viewport": "Follow a conversation",
	composer: "Compose a message",
	stream: "Streaming reply",
	steps: "Progress",
	ask: "Choose an answer",
	approval: "Review an action",
}

export const ConversationSection = Html.component({
	name: "ConversationSection",
	props: Schema.Struct({ example: Schema.String }),
	model: Schema.Struct({
		messages: Schema.Array(ThreadMessage),
		streaming: Schema.Literals(["streaming", "stopped", "succeeded"]),
		approval: Schema.NullOr(Schema.String),
		answer: Schema.NullOr(Schema.String),
		refuseSend: Schema.Boolean,
		outcome: Schema.NullOr(Outcome),
	}),
	message: Message,
}).make({
	init: ({ props }) => ({
		messages: [
			{ id: "m1", actor: me, at: at(41), body: "Find last year's conference receipt and **expense** it." },
			{
				id: "m2",
				actor: agent,
				at: at(42),
				body: "Found it in Gmail: the 2-day pass, `$749`. I'll log it once you approve the email.",
				onBehalfOf: me,
			},
			...(props.example === "conversation-viewport" ? [
				{ id: "m3", actor: me, at: at(43), body: "Before you send it, please check which cost center covers the pass." },
				{ id: "m4", actor: agent, at: at(44), body: "The events budget covers registration. I have the receipt and the cost center ready for review." },
			] : []),
		],
		streaming: "streaming",
		approval: null,
		answer: null,
		refuseSend: false,
		outcome: null,
	}),
	update: {
		ToggledRefusal: ($) => $.evolve({ refuseSend: !$.model.refuseSend }),
		Sent: ($, { text, request }) => {
			if (request !== undefined && $.model.refuseSend) {
				return $.evolve({ outcome: { _tag: "Refused", request, reason: "The message couldn’t be sent. Try again." } })
			}
			return $.evolve({
				messages: (m) => [...m, { id: `m${m.length + 1}`, actor: me, at: at(45), body: text }],
				streaming: "streaming",
				outcome: request === undefined ? null : { _tag: "Accepted", request },
			})
		},
		ClickedStop: ($) => $.evolve({ streaming: "stopped" }),
		Chose: ($, { choice }) => $.evolve({ approval: choice }),
		Answered: ($, { value }) => $.evolve({ answer: value }),
		// Copy is the app's business (the clipboard); the gallery only shows Delete taking effect
		RequestedAction: ($, { message, action }) =>
			action === "delete" ? $.evolve({ messages: (all) => all.filter((m) => m.id !== message) }) : $.model,
	},
	view: (h, model) => {
		const { example } = h.props
		const title = titles[example] ?? "Conversation"
		const stream = () =>
			Stream(h, {
				status: model.streaming,
				text: "I found the receipt and added it to the **Finance** sheet.",
				stoppedBy: { ...me, name: "Ada" },
				onStop: Message.ClickedStop(),
			})
		const viewportExample = example === "conversation-viewport"
		const composerExample = example === "composer"
		const thread = (withPending: boolean) => ThreadView(h, {
			key: "thread",
			props: {
				messages: model.messages.map((m) => ({ ...m, actions: actionsFor(m.actor.id) })),
				me: me.id,
				label: "Conversation",
				pendingActor: withPending ? agent : undefined,
				agentId: "gallery-thread",
			},
			onEmit: { RequestedAction: ({ message, action }) => Message.RequestedAction({ message, action }) },
		})
		return Section(h, {
			title,
			kit: viewportExample ? "K-CONVERSATION-VIEWPORT · K-THREAD · K-COMPOSER"
				: "K-THREAD · K-STREAM · K-STEPS · K-CHECKLIST · K-ASK · K-APPROVAL · K-COMPOSER",
			note: viewportExample ? "Scroll up to read earlier messages. Use Jump to latest to resume following."
				: composerExample ? "Enable Simulate a refusal and send a message. Then turn it off to retry the same draft."
				: example === "thread" ? "Hover or focus a message to see its actions." : undefined,
			children: [
				h.div.attrs(sx(gallery.column)).children(
					example === "thread" && thread(true),
					viewportExample && ConversationViewport(h, {
						key: "viewport", props: { label: "Conversation history", maxHeight: 224 },
						slots: { content: thread(false) },
					}),
					example === "stream" && stream(),
					example === "steps" &&
						Steps(h, {
							steps: [
								{
									id: "s1",
									title: "Searched Gmail for “conference receipt 2025”",
									status: "succeeded",
									duration: "1.2s",
									input: '{ "query": "conference receipt 2025" }',
									result: "1 message: Receipt — 2-day pass, $749",
								},
								{ id: "s2", title: "Opened the Finance sheet", status: "succeeded", duration: "0.8s" },
								{ id: "s3", title: "Email the receipt to finance", status: "waiting" },
							],
						}),
					example === "steps" &&
						Checklist(h, {
							items: [
								{ id: "c1", label: "Find last year's receipt", status: "done" },
								{ id: "c2", label: "Log the expense", status: "in-progress" },
								{ id: "c3", label: "Email finance", status: "not-started" },
							],
						}),
					example === "ask" &&
						Ask(h, {
							key: "ask",
							props: {
								id: "card",
								question: "Which card should I use for this year's pass?",
								options: [
									{ value: "work", label: "Work card ••42" },
									{ value: "personal", label: "Personal card ••07" },
								],
								answer: model.answer === null ? null : { value: model.answer, actor: { ...me, name: "Ada" } },
								can: ["answer"],
							},
							onEmit: { Answered: ({ value }) => Message.Answered({ value }) },
						}),
					example === "approval" &&
						Approval(h, {
							key: "approval",
							props: {
								id: "email-finance",
								title: "Email the receipt to finance",
								fields: [
									{ label: "To", value: "finance@example.com" },
									{ label: "Subject", value: "2-day pass receipt, $749" },
									{
										label: "Body",
										value: "Hi team,\nAttached is the receipt for the conference pass.\nThanks!",
										kind: "long",
									},
								],
								digest: "email:finance@example.com:sha256:7f3a",
								actor: agent,
								choices: [
									{ id: "not-now", label: "Not now" },
									{ id: "always", label: "Always allow" },
									{ id: "allow", label: "Allow", primary: true },
								],
								can: ["answer"],
								expires: "Expires in 30 minutes",
								state:
									model.approval === null
										? { _tag: "Pending" }
										: { _tag: "Answered", choice: model.approval, actor: { ...me, name: "Ada" }, at: at(46) },
							},
							onEmit: { Chose: ({ choice }) => Message.Chose({ choice }) },
						}),
					composerExample && h.label.attrs(sx(gallery.row)).children(
						h.input.attrs({ type: "checkbox" }).checked(model.refuseSend).on("change", Message.ToggledRefusal()),
						"Simulate a refusal",
					),
					(composerExample || viewportExample) &&
						Composer(h, {
							key: "composer",
							props: {
								label: "Message the agent",
								outcome: composerExample ? model.outcome : undefined,
								modes: composerExample ? [
									{ id: "agent", label: "Agent" },
									{ id: "ask", label: "Ask" },
								] : undefined,
								attachments: composerExample,
							},
							onEmit: { Sent: ({ text, request }) => Message.Sent({ text, request }), Attached: () => undefined },
						}),
					composerExample &&
						model.outcome?._tag === "Accepted" &&
						h.p.attr("role", "status").children("Sent: ", model.messages.at(-1)?.body),
				),
			],
		})
	},
})

/** What agents may do in this section: collected into the docs' allow list (agent.config.ts). */
