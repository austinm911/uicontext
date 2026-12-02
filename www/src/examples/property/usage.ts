import type { Html } from "@effect/ui/html"
import { type Item, type Property, ValueView } from "../../../../src/kit/Property.ts"

// One value, drawn the way its field's kind reads: a pill, a person, stars, money, a date.
export const FieldValue = <M>(h: Html.H<M>, field: Property, record: Item) =>
	ValueView(h, { property: field, value: record.values[field.key] ?? null, locale: "en-US" })
