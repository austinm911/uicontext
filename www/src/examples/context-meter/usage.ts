import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { ContextMeter } from "../../../../src/chat/ContextMeter.ts"
import type { ContextUsage } from "../../../../src/domain/Chat.ts"

const Message = UiSchema.TaggedEnum({ ClickedSummarize: {} })

// count the tokens your model will read, and start a new chat with a summary when asked
export const ChatContext = (h: Html.H<typeof Message.Type>, usage: ContextUsage) =>
	ContextMeter(h, { props: { usage }, onEmit: { RequestedSummary: () => Message.ClickedSummarize() } })
