import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Stream, type StreamStatus } from "../../../../src/kit/Stream.ts"

const Message = UiSchema.TaggedEnum({ ClickedStopReply: {}, ClickedRetryReply: {} })

// your app appends each chunk to `text` as it arrives, and sets `status` when the reply ends
export const Reply = (h: Html.H<typeof Message.Type>, reply: { readonly status: StreamStatus; readonly text: string }) =>
	Stream(h, {
		key: "reply-1",
		status: reply.status,
		text: reply.text,
		onStop: Message.ClickedStopReply(),
		onRetry: Message.ClickedRetryReply(),
	})
