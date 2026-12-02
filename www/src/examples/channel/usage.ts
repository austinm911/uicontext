import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Channel } from "../../../../src/kit/Channel.ts"
import type { ChannelMessage } from "../../../../src/kit/Channel.ts"

const Message = UiSchema.TaggedEnum({
	Reacted: { message: Schema.String, emoji: Schema.String, on: Schema.Boolean },
	OpenedThread: { message: Schema.String },
})

export const TriageChannel = (h: Html.H<typeof Message.Type>, messages: ReadonlyArray<ChannelMessage>) =>
	Channel(h, {
		props: { label: "#triage", messages, me: "ada", can: ["react", "reply"] },
		onEmit: {
			RequestedReaction: ({ message, emoji, on }) => Message.Reacted({ message, emoji, on }),
			RequestedOpenThread: ({ message }) => Message.OpenedThread({ message }),
			RequestedDismiss: () => undefined,
			RequestedEdit: () => undefined,
			RequestedAction: () => undefined,
			RequestedSave: () => undefined,
			RequestedDelete: () => undefined,
			RequestedRetry: () => undefined,
			RequestedMarkUnread: () => undefined,
		},
	})
