import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { ToggleGroup } from "../../../../src/ToggleGroup.ts"

const Message = UiSchema.TaggedEnum({ ChangedMarks: { marks: Schema.Array(Schema.String) } })

export const Marks = (h: Html.H<typeof Message.Type>, marks: ReadonlyArray<string>) =>
	ToggleGroup(h, {
		label: "Text style",
		multiple: true,
		value: marks,
		items: [
			{ value: "bold", label: "Bold", shortcut: "mod+b" },
			{ value: "italic", label: "Italic", shortcut: "mod+i" },
		],
		onChange: (next) => Message.ChangedMarks({ marks: next }),
	})
