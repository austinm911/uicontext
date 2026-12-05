import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import type { Actor } from "../src/domain/Actor.ts"
import { Stream } from "../src/kit/Stream.ts"
import { Summary } from "../src/kit/Summary.ts"
import { ConversationMessage, ConversationViewWithBodies } from "../src/kit/Conversation.ts"
import { sx } from "../src/Sx.ts"
import { scheme } from "../src/themes.stylex.ts"

const person: Actor = { id: "reader", name: "Reader", kind: "person" }
const assistant: Actor = { id: "duet", name: "Duet", kind: "agent" }
const briefs = new Map([["brief-B", "B"], ["brief-D", "D"]])
const messages: ReadonlyArray<ConversationMessage> = [
	{ id: "A", actor: person, at: "2026-03-12T08:28:00", body: "Plain reply A" },
	{
		id: "brief-B",
		actor: assistant,
		at: "2026-03-12T08:29:00",
		body: "Original brief B snapshot",
		onBehalfOf: person,
		actions: [{ id: "delete", label: "Delete", tone: "danger" }],
	},
	{ id: "C", actor: person, at: "2026-03-12T08:30:00", body: "Plain reply C" },
	{
		id: "brief-D", actor: assistant, at: "2026-03-12T08:31:00", body: "Original brief D snapshot",
		actions: [{ id: "delete", label: "Delete", tone: "danger" }],
	},
]
const Message = UiSchema.TaggedEnum({
	LoadedBrief: {},
	Requested: { message: Schema.String, action: Schema.String },
})

export const ThreadBodyHost = Html.component({
	name: "ThreadBodyHost",
	props: Schema.Struct({
		appearance: Schema.Literals(["light", "dark"]),
		bodyMessageIds: Schema.Array(Schema.String),
		loaded: Schema.Boolean,
	}),
	model: Schema.Struct({ messages: Schema.Array(ConversationMessage), loaded: Schema.Boolean, deleted: Schema.String }),
	message: Message,
}).make({
	init: ({ props }) => ({ messages, loaded: props.loaded, deleted: "" }),
	update: {
		LoadedBrief: ($) => $.evolve({ loaded: true }),
		Requested: ($, { message, action }) =>
			action === "delete"
				? $.evolve({ messages: (all) => all.filter((entry) => entry.id !== message), deleted: message })
				: $.model,
	},
	view: (h, model) => h.div.attrs(sx(scheme[h.props.appearance])).children(
		h.button.attrs({ type: "button" }).on("click", Message.LoadedBrief()).children("Load brief"),
		ConversationViewWithBodies(h, {
			key: "thread",
			props: {
				messages: model.messages,
				label: "Conversation",
				agentId: "conversation",
				pendingActor: assistant,
			},
			renderBody: (message) => {
				const brief = briefs.get(message.id)
				if (brief === undefined || !model.loaded || !h.props.bodyMessageIds.includes(message.id)) return undefined
				return Summary(h, {
					key: message.id,
					props: {
						id: message.id,
						title: `Morning Brief ${brief}`,
						status: "succeeded",
						text: `Delivered brief ${brief}`,
						sources: [],
						can: ["stop"],
					},
					onEmit: {
						RequestedGenerate: () => undefined,
						RequestedRegenerate: () => undefined,
						RequestedStop: () => undefined,
						RequestedOpenSource: () => undefined,
					},
				})
			},
			slots: { pending: Stream(h, { status: "streaming", text: "Pending reply E" }) },
			onEmit: { RequestedAction: ({ message, action }) => Message.Requested({ message, action }) },
		}),
		h.output.children(model.deleted),
	),
})
