import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Effort, EffortPicker, ResearchToggle } from "../../../../src/chat/ComposerControls.ts"

const Message = UiSchema.TaggedEnum({ ToggledResearch: {}, PickedEffort: { effort: Effort } })

// both go in the composer's `tools` slot; the chat keeps the values
export const ChatControls = (h: Html.H<typeof Message.Type>, research: boolean, effort: Effort) => [
	ResearchToggle(h, { on: research, onToggle: Message.ToggledResearch() }),
	EffortPicker(h, { props: { value: effort }, onEmit: { RequestedChange: ({ effort: picked }) => Message.PickedEffort({ effort: picked }) } }),
]
