import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { type Citation, CitedProse } from "../../../../src/kit/Cite.ts"

const Message = UiSchema.TaggedEnum({ OpenedSource: { id: Schema.String } })

// `[n]` markers in the agent's Markdown become chips; a click opens the source in the app
export const Answer = (h: Html.H<typeof Message.Type>, text: string, sources: ReadonlyArray<Citation>) =>
	CitedProse(h, text, sources, { onOpen: (id) => Message.OpenedSource({ id }) })
