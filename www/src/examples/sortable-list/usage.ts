import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { SortableList } from "../../../../src/SortableList.ts"

const Message = UiSchema.TaggedEnum({ Reordered: { from: Schema.Number, to: Schema.Number } })

export const Steps = (h: Html.H<typeof Message.Type>, steps: ReadonlyArray<{ readonly id: string; readonly title: string }>) =>
	SortableList(h, { label: "Onboarding steps", items: steps.map((s) => ({ id: s.id, label: s.title })), onReorder: (from, to) => Message.Reordered({ from, to }) })
