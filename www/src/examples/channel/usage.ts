import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Channel } from "../../../../src/Channel.ts"
import type { ChannelMessage } from "../../../../src/Channel.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({
	Reacted: { message: Schema.String, emoji: Schema.String, on: Schema.Boolean },
	OpenedThread: { message: Schema.String },
})

export const TriageChannel = (h: Html.H<typeof Message.Type>, messages: ReadonlyArray<ChannelMessage>) =>
	Channel(h, {
		props: { label: "#triage", messages, me: "ada", can: ["react", "reply"] },
		onEmit: only({
			RequestedReaction: ({ message, emoji, on }) => Message.Reacted({ message, emoji, on }),
			RequestedOpenThread: ({ message }) => Message.OpenedThread({ message }),
		}),
	})
