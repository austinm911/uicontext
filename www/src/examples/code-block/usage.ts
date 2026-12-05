import type { Html } from "effect/ui/html"
import { CodeBlock } from "../../../../src/CodeBlock.ts"

export const Install = <M>(h: Html.H<M>) => CodeBlock(h, { props: { code: "npm install effect", language: "sh" } })
