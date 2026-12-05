import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import type { Outcome } from "../../../../src/domain/Outcome.ts"
import { Property } from "../../../../src/domain/Record.ts"
import { FieldEditor } from "../../../../src/FieldEditor.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({
	RequestedSaveField: { request: Schema.String, field: Property },
	ClosedFieldEditor: {},
})

// `editing` is the field being changed, or null for a new one; `open` shows the dialog.
export const EditField = (
	h: Html.H<typeof Message.Type>,
	open: boolean,
	editing: Property | null,
	fields: ReadonlyArray<Property>,
	outcome: Outcome | null,
) =>
	FieldEditor(h, {
		props: { open, field: editing, fields, outcome },
		onEmit: only({
			// save the field, then answer with { _tag: "Accepted", request } as `outcome`
			RequestedSaveField: (save) => Message.RequestedSaveField(save),
			RequestedClose: () => Message.ClosedFieldEditor(),
		}),
	})
