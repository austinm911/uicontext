import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { EmptyNote } from "../../../../src/EmptyNote.ts"

const Message = UiSchema.TaggedEnum({ AddedTask: {} })

export const NoTasks = (h: Html.H<typeof Message.Type>) =>
	EmptyNote(h, { text: "No tasks due this week.", action: { label: "Add a task", onPress: Message.AddedTask() } })
