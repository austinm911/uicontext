import type { Html } from "effect/ui/html"
import { type ToolCall, ToolCalls } from "../../../../src/ToolCall.ts"

// an answer's calls, in order: past tense when done, present tense while running
export const AnswerTools = <M>(h: Html.H<M>, calls: ReadonlyArray<ToolCall>, answer: string) =>
	ToolCalls(h, { calls, key: answer })
