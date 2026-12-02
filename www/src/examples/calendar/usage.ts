import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import type { Outcome } from "../../../../src/domain/Outcome.ts"
import { type Item, type Property, Value } from "../../../../src/domain/Record.ts"
import { Calendar } from "../../../../src/kit/Calendar.ts"

const Message = UiSchema.TaggedEnum({
	RequestedMonth: { month: Schema.String },
	RequestedEditTask: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
	RequestedNewTask: { due: Value },
})

export const TaskCalendar = (
	h: Html.H<typeof Message.Type>,
	tasks: ReadonlyArray<Item>,
	fields: ReadonlyArray<Property>,
	month: string,
	outcomes: ReadonlyArray<Outcome>,
) =>
	Calendar(h, {
		props: { label: "Tasks", records: tasks, fields, view: { start: "due" }, month, create: "New task", outcomes },
		onEmit: {
			// the app owns the month, usually in the URL
			RequestedMonth: ({ month }) => Message.RequestedMonth({ month }),
			// dropping a task on another day is an edit of `due`; answer it through `outcomes`
			RequestedEdit: (edit) => Message.RequestedEditTask(edit),
			RequestedCreate: ({ values }) => Message.RequestedNewTask({ due: values?.["due"] ?? null }),
			RequestedOpen: () => undefined,
			RequestedAction: () => undefined,
			RequestedReorder: () => undefined,
			RequestedView: () => undefined,
			Selected: () => undefined,
		},
	})
