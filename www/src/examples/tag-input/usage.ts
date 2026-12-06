import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { TagInput } from "../../../../src/TagInput.ts"

const Message = UiSchema.TaggedEnum({ RequestedLabels: { tags: Schema.Array(Schema.String) } })

export const LabelsField = (h: Html.H<typeof Message.Type>, labels: ReadonlyArray<string>) =>
	TagInput(h, {
		props: { label: "Labels", tags: labels, suggestions: ["bug", "design", "docs"] },
		onEmit: { RequestedChange: ({ tags }) => Message.RequestedLabels({ tags }) },
	})
