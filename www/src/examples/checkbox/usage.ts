import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Checkbox } from "../../../../src/Checkbox.ts"

const Message = UiSchema.TaggedEnum({ ToggledArchive: { checked: Schema.Boolean } })

export const ArchiveDone = (h: Html.H<typeof Message.Type>, archive: boolean) =>
	Checkbox(h, {
		checked: archive,
		label: "Archive finished issues",
		onToggle: (checked) => Message.ToggledArchive({ checked }),
	})
