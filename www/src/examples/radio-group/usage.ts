import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { RadioGroup } from "../../../../src/RadioGroup.ts"

const Message = UiSchema.TaggedEnum({ PickedDensity: { value: Schema.String } })

export const DensityPicker = (h: Html.H<typeof Message.Type>, density: string) =>
	RadioGroup(h, {
		id: "row-density",
		label: "Row density",
		value: density,
		options: [
			{ value: "compact", label: "Compact" },
			{ value: "comfortable", label: "Comfortable" },
		],
		onChange: (value) => Message.PickedDensity({ value }),
	})
