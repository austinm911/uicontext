import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ThreadView } from "../../../../src/kit/Thread.ts"
import type { ThreadMessage } from "../../../../src/kit/Thread.ts"

const Message = UiSchema.TaggedEnum({ RequestedMessageAction: { message: Schema.String, action: Schema.String } })

export const IssueThread = (h: Html.H<typeof Message.Type>, messages: ReadonlyArray<ThreadMessage>) =>
	ThreadView(h, {
		props: {
			label: "Discussion",
			messages, // each with an actor, an ISO `at`, a Markdown body and its `actions`
			me: "ada",
		},
		onEmit: { RequestedAction: ({ message, action }) => Message.RequestedMessageAction({ message, action }) },
	})
