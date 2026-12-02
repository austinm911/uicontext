import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { SegmentedControl } from "../../../../src/SegmentedControl.ts"

const Message = UiSchema.TaggedEnum({ PickedRange: { value: Schema.String } })

export const RangeControl = (h: Html.H<typeof Message.Type>, range: string) =>
	SegmentedControl(h, {
		label: "Range",
		value: range,
		options: [
			{ value: "day", label: "Day" },
			{ value: "week", label: "Week" },
			{ value: "month", label: "Month" },
		],
		onPick: (value) => Message.PickedRange({ value }),
	})
