import type { Html } from "@effect/ui/html"
import { type ToolCall, ToolCallGroup } from "../../../../src/kit/ToolCallGroup.ts"

// one group per run of calls between the agent's messages; it opens while a call runs and folds after
export const Calls = <M>(h: Html.H<M>, id: string, calls: ReadonlyArray<ToolCall>) =>
	ToolCallGroup(h, { key: id, props: { id, calls } })
