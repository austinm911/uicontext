import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { type Property, View } from "../../../../src/domain/Record.ts"
import { ViewToolbar } from "../../../../src/kit/Filter.ts"

const Message = UiSchema.TaggedEnum({ ChangedView: { view: View } })

// Keep one View in your model and pass it to the toolbar and to the List, Board or Data Grid under it.
export const TaskToolbar = (h: Html.H<typeof Message.Type>, fields: ReadonlyArray<Property>, view: View) =>
	ViewToolbar(h, {
		props: { label: "Tasks", fields, view, layouts: ["list", "board", "table"] },
		onEmit: {
			RequestedView: ({ view }) => Message.ChangedView({ view }),
			RequestedSelectView: () => undefined,
			RequestedSaveView: () => undefined,
			RequestedDeleteView: () => undefined,
			RequestedRenameView: () => undefined,
			RequestedShareView: () => undefined,
			RequestedEditField: () => undefined,
		},
	})
