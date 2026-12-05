import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { InlineEdit } from "../../../../src/InlineEdit.ts"

const Message = UiSchema.TaggedEnum({ Renamed: { value: Schema.String } })

export const Title = (h: Html.H<typeof Message.Type>, title: string) =>
	InlineEdit(h, { key: "title", props: { value: title, label: "Dashboard name", size: "title" }, onEmit: { Committed: ({ value }) => Message.Renamed({ value }) } })
