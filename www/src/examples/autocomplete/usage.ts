import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Autocomplete } from "../../../../src/Autocomplete.ts"

const Message = UiSchema.TaggedEnum({ ChangedCity: { value: Schema.String } })

const cities = ["Lisbon", "London", "Los Angeles", "Lyon"].map((label) => ({ value: label, label }))

export const City = (h: Html.H<typeof Message.Type>, city: string) =>
	Autocomplete(h, { key: "city", props: { label: "City", value: city, suggestions: cities }, onEmit: { RequestedChange: ({ value }) => Message.ChangedCity({ value }) } })
