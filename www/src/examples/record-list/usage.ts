import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import type { Outcome } from "../../../../src/domain/Outcome.ts"
import { type Item, type Property, Value } from "../../../../src/domain/Record.ts"
import { RecordList } from "../../../../src/RecordList.ts"

const Message = UiSchema.TaggedEnum({
	RequestedEditTask: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
	OpenedTask: { id: Schema.String },
})

export const TaskList = (
	h: Html.H<typeof Message.Type>,
	tasks: ReadonlyArray<Item>,
	fields: ReadonlyArray<Property>,
	outcomes: ReadonlyArray<Outcome>,
) =>
	RecordList(h, {
		props: {
			label: "Tasks",
			records: tasks,
			fields,
			view: { groupBy: "status" },
			columns: [{ key: "status", at: "start", compact: true }, { key: "assignee", compact: true }],
			outcomes,
		},
		onEmit: {
			RequestedEdit: (edit) => Message.RequestedEditTask(edit),
			RequestedOpen: ({ item }) => Message.OpenedTask({ id: item }),
			RequestedView: () => undefined,
			RequestedAction: () => undefined,
			RequestedReorder: () => undefined,
			RequestedCreate: () => undefined,
			Selected: () => undefined,
		},
	})
