import { UiSchema } from "@effect/ui"
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { ThreadPane } from "../../../../src/kit/ThreadPane.ts"

const Message = UiSchema.TaggedEnum({ ClosedThread: {} })

// `replies` and `composer` are your Channel (with `thread: true`) and Composer
export const ReplyPane = (
	h: Html.H<typeof Message.Type>,
	open: boolean,
	replies: View.Content<typeof Message.Type>,
	composer: View.Content<typeof Message.Type>,
) =>
	ThreadPane(h, {
		props: { open, title: "Thread", subtitle: "#triage" },
		onEmit: { RequestedClose: () => Message.ClosedThread() },
		slots: { content: replies, composer },
	})
