import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { GroupHeader } from "../../../../src/GroupHeader.ts"

const Message = UiSchema.TaggedEnum({ ToggledDone: {} })

export const DoneHeader = (h: Html.H<typeof Message.Type>, open: boolean) =>
	GroupHeader(h, { title: "Done", count: 12, sticky: true, open, onToggle: Message.ToggledDone(), controls: "done-rows" })
