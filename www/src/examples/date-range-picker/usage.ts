import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { DateRange } from "../../../../src/dates/DateMath.ts"
import { DateRangePicker } from "../../../../src/DateRangePicker.ts"

const Message = UiSchema.TaggedEnum({ PickedPeriod: { value: DateRange, compare: Schema.Boolean } })

export const Period = (h: Html.H<typeof Message.Type>, period: DateRange | null, compare: boolean, today: string) =>
	DateRangePicker(h, {
		props: { label: "Period", value: period, today, offerCompare: true, compare },
		onEmit: { RequestedChange: ({ value, compare: against }) => Message.PickedPeriod({ value, compare: against !== null }) },
	})
