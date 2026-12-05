import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { SwipeList } from "../../../../src/SwipeList.ts"

const Message = UiSchema.TaggedEnum({ Deleted: { id: Schema.String } })

export const Tasks = (h: Html.H<typeof Message.Type>, tasks: ReadonlyArray<{ readonly id: string; readonly title: string }>) =>
	SwipeList(h, {
		key: "tasks",
		props: { label: "Tasks", items: tasks, left: { id: "delete", label: "Delete", tone: "danger", removes: true } },
		onEmit: { Acted: ({ id }) => Message.Deleted({ id }) },
	})
