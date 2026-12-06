import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { type PromptSuggestion, PromptSuggestions, promptOf } from "../../../../src/chat/PromptSuggestions.ts"

const Message = UiSchema.TaggedEnum({ PickedSuggestion: { prompt: Schema.String } })

export const Starters = (h: Html.H<typeof Message.Type>, suggestions: ReadonlyArray<PromptSuggestion>) =>
	PromptSuggestions(h, { suggestions, onSelect: (s) => Message.PickedSuggestion({ prompt: promptOf(s) }) })
