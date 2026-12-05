import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import type { ChartDay } from "../../../../src/charts/Data.ts"
import { Heatmap } from "../../../../src/charts/Heatmap.ts"

const Message = UiSchema.TaggedEnum({
	SelectedDeployDay: { date: Schema.String },
})

export const DeployCalendar = (h: Html.H<typeof Message.Type>, days: ReadonlyArray<ChartDay>) =>
	Heatmap(h, {
		props: { label: "Production deploys", days, noun: { one: "deploy", other: "deploys" } },
		onEmit: {
			// list that day's deploys
			RequestedSelect: ({ date }) => Message.SelectedDeployDay({ date }),
			Highlighted: () => undefined,
			RequestedRetry: () => undefined,
		},
	})
