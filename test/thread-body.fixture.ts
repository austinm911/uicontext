import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Stream } from "../src/kit/Stream.ts"
import { Summary } from "../src/kit/Summary.ts"
import { ThreadMessage, ThreadViewWithBodies } from "../src/kit/Thread.ts"
import { sx } from "../src/Sx.ts"
import { scheme } from "../src/themes.stylex.ts"

const person = { id: "reader", name: "Reader" }
const assistant = { id: "duet", name: "Duet", agent: true }
const briefs = new Map([["brief-B", "B"], ["brief-D", "D"]])
const messages: ReadonlyArray<ThreadMessage> = [
	{ id: "A", author: person, at: "8:28", text: "Plain reply A" },
	{
		id: "brief-B",
		author: assistant,
		at: "8:29",
		text: "Original brief B snapshot",
		onBehalfOf: "Reader",
		actions: [{ id: "delete", label: "Delete", tone: "danger" }],
	},
	{ id: "C", author: person, at: "8:30", text: "Plain reply C" },
	{
		id: "brief-D", author: assistant, at: "8:31", text: "Original brief D snapshot",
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
	model: Schema.Struct({ messages: Schema.Array(ThreadMessage), loaded: Schema.Boolean, deleted: Schema.String }),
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
		ThreadViewWithBodies(h, {
			key: "thread",
			props: {
				messages: model.messages,
				label: "Conversation",
				agentId: "conversation",
				pendingAuthor: assistant,
			},
			renderBody: (message) => {
				const brief = briefs.get(message.id)
				if (brief === undefined || !model.loaded || !h.props.bodyMessageIds.includes(message.id)) return undefined
				return Summary(h, {
					key: message.id,
					props: {
						id: message.id,
						title: `Morning Brief ${brief}`,
						status: "done",
						text: `Delivered brief ${brief}`,
						sources: [],
						canRegenerate: false,
					},
					onEmit: {
						RequestedGenerate: () => undefined,
						RequestedRegenerate: () => undefined,
						RequestedStop: () => undefined,
						OpenedSource: () => undefined,
					},
				})
			},
			slots: { pending: Stream(h, { status: "streaming", text: "Pending reply E" }) },
			onEmit: { RequestedAction: ({ message, action }) => Message.Requested({ message, action }) },
		}),
		h.output.children(model.deleted),
	),
})
