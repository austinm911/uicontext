import type { Html } from "@effect/ui/html"
import { Prose } from "../../../../src/kit/Prose.ts"

// Markdown from a person or an agent, drawn as elements: raw HTML in it stays text
export const Reply = <M>(h: Html.H<M>, markdown: string) => Prose(h, markdown)
