import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import type { Outcome } from "../../../../src/domain/Outcome.ts"
import { type Item, type Property, Value } from "../../../../src/domain/Record.ts"
import { Board } from "../../../../src/kit/Board.ts"

const Message = UiSchema.TaggedEnum({
	RequestedEditTask: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
	RequestedNewTask: { status: Schema.String },
})

export const TaskBoard = (
	h: Html.H<typeof Message.Type>,
	tasks: ReadonlyArray<Item>,
	fields: ReadonlyArray<Property>,
	outcomes: ReadonlyArray<Outcome>,
) =>
	Board(h, {
		props: { label: "Tasks", records: tasks, fields, view: { groupBy: "status" }, create: "New task", outcomes },
		onEmit: {
			// dropping a card in another column is an edit of `status`
			RequestedEdit: (edit) => Message.RequestedEditTask(edit),
			RequestedCreate: ({ group }) => Message.RequestedNewTask({ status: group ?? "" }),
			RequestedView: () => undefined,
			RequestedReorder: () => undefined,
			RequestedOpen: () => undefined,
			RequestedAction: () => undefined,
			Selected: () => undefined,
		},
	})
