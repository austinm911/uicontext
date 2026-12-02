import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import type { Item, Property } from "../../../../src/domain/Record.ts"
import { Peek } from "../../../../src/kit/Peek.ts"

// List, Board and Data Grid open Peek themselves with Space. Use it directly beside any other view.
const Message = UiSchema.TaggedEnum({
	ClosedPeek: {},
	SteppedPeek: { by: Schema.Literals([1, -1]) },
})

export const TaskPeek = (h: Html.H<typeof Message.Type>, tasks: ReadonlyArray<Item>, fields: ReadonlyArray<Property>, peeking: number | null) =>
	Peek(h, {
		record: peeking === null ? undefined : tasks[peeking],
		fields,
		position: { index: peeking ?? 0, count: tasks.length },
		onClose: Message.ClosedPeek(),
		onStep: (by) => Message.SteppedPeek({ by }),
	})
