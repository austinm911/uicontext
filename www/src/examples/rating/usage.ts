import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Rating } from "../../../../src/Rating.ts"

const Message = UiSchema.TaggedEnum({ Rated: { stars: Schema.NullOr(Schema.Number) } })

export const Review = (h: Html.H<typeof Message.Type>, stars: number | null) =>
	Rating(h, { label: "Your rating", name: "rating", showLabel: true, value: stars, onChange: (next) => Message.Rated({ stars: next }) })
