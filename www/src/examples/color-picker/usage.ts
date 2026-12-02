import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ColorPicker } from "../../../../src/canvas/ColorPicker.ts"

const Message = UiSchema.TaggedEnum({ RequestedFill: { color: Schema.String, live: Schema.Boolean } })

export const Fill = (h: Html.H<typeof Message.Type>, color: string) =>
	ColorPicker(h, {
		props: { value: color },
		onEmit: {
			RequestedColor: ({ color: next, live }) => Message.RequestedFill({ color: next, live }),
			RequestedToken: ({ color: next }) => Message.RequestedFill({ color: next, live: false }),
		},
	})
