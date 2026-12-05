import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { CheckboxGroup } from "../../../../src/CheckboxGroup.ts"

const Message = UiSchema.TaggedEnum({ ChangedFields: { fields: Schema.Array(Schema.String) } })

export const ExportFields = (h: Html.H<typeof Message.Type>, fields: ReadonlyArray<string>) =>
	CheckboxGroup(h, {
		id: "export",
		legend: "Include in the export",
		options: [{ value: "email", label: "Email" }, { value: "plan", label: "Plan" }, { value: "spend", label: "Spend this year" }],
		value: fields,
		all: "All fields",
		onChange: (next) => Message.ChangedFields({ fields: next }),
	})
