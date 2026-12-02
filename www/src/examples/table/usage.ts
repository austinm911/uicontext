import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import type { Outcome } from "../../../../src/domain/Outcome.ts"
import { type Item, type Property, View } from "../../../../src/domain/Record.ts"
import { Table } from "../../../../src/kit/Table.ts"
import { Value } from "../../../../src/kit/Property.ts"

const Message = UiSchema.TaggedEnum({
	RequestedEditTask: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
	ChangedTaskView: { view: View },
})

interface Model {
	readonly tasks: ReadonlyArray<Item>
	readonly fields: ReadonlyArray<Property>
	readonly view: View
	readonly outcomes: ReadonlyArray<Outcome>
}

export const Tasks = (h: Html.H<typeof Message.Type>, { tasks, fields, view, outcomes }: Model) =>
	Table(h, {
		props: { label: "Tasks", records: tasks, fields, view, title: { label: "Task", editable: true }, outcomes },
		onEmit: {
			// save the edit, then answer with { _tag: "Accepted" | "Refused", request } in `outcomes`
			RequestedEdit: (edit) => Message.RequestedEditTask(edit),
			// sorting, resizing and hiding columns come back as the next view
			RequestedView: ({ view }) => Message.ChangedTaskView({ view }),
			RequestedOpen: () => undefined,
			RequestedCreate: () => undefined,
			RequestedAction: () => undefined,
			RequestedReorder: () => undefined,
			RequestedCellAction: () => undefined,
			RequestedAddColumn: () => undefined,
			RequestedColumnAction: () => undefined,
			Selected: () => undefined,
		},
	})
