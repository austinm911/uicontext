import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { NumberScrubber } from "../../../../src/canvas/NumberScrubber.ts"

const Message = UiSchema.TaggedEnum({ RequestedWidth: { value: Schema.Number, live: Schema.Boolean } })

export const WidthField = (h: Html.H<typeof Message.Type>, width: number) =>
	NumberScrubber(h, {
		props: { label: "W", name: "Width", value: width, min: 1 },
		onEmit: {
			RequestedValue: ({ value, live }) => Message.RequestedWidth({ value, live }),
			RequestedShift: ({ by, live }) => Message.RequestedWidth({ value: width + by, live }),
		},
	})
