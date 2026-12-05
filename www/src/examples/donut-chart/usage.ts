import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import type { ChartDatum } from "../../../../src/charts/Data.ts"
import { PieChart } from "../../../../src/charts/PieChart.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({
	SelectedPlanSlice: { id: Schema.String },
})

export const CustomersByPlan = (h: Html.H<typeof Message.Type>, data: ReadonlyArray<ChartDatum>) =>
	PieChart(h, {
		props: { label: "Active customers by plan", data, center: "customers" },
		onEmit: only({
			// filter the customer list to the plan
			RequestedSelect: ({ id }) => Message.SelectedPlanSlice({ id }),
		}),
	})
