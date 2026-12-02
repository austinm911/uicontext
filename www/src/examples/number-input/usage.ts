import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { NumberInput } from "../../../../src/NumberInput.ts"

const Message = UiSchema.TaggedEnum({ UpdatedSeats: { seats: Schema.NullOr(Schema.Number) } })

export const SeatsInput = (h: Html.H<typeof Message.Type>, seats: number | null) =>
	NumberInput(h, {
		label: "Seats",
		value: seats,
		min: 1,
		max: 500,
		onChange: (next) => Message.UpdatedSeats({ seats: next }),
	})
