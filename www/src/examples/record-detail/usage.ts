import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import type { Outcome } from "../../../../src/domain/Outcome.ts"
import { type Item, type Property, Value } from "../../../../src/domain/Record.ts"
import { Detail } from "../../../../src/Detail.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({
	RequestedEditTask: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
	RequestedArchive: { id: Schema.String },
})

export const TaskPage = (h: Html.H<typeof Message.Type>, task: Item, fields: ReadonlyArray<Property>, outcomes: ReadonlyArray<Outcome>) =>
	Detail(h, {
		props: { record: task, fields, titleEditable: true, actions: [{ id: "archive", label: "Archive" }], outcomes },
		onEmit: only({
			RequestedEdit: (edit) => Message.RequestedEditTask(edit),
			RequestedAction: ({ items }) => Message.RequestedArchive({ id: items[0] ?? task.id }),
		}),
		slots: { body: h.p.children(task.note ?? "") },
	})
