import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { RunHistory } from "../../../../src/kit/Runs.ts"
import type { RunSummary } from "../../../../src/kit/Runs.ts"

const Message = UiSchema.TaggedEnum({
	OpenedRun: { id: Schema.String },
	ReplayedRuns: { ids: Schema.Array(Schema.String) },
})

export const InvoiceSyncRuns = (h: Html.H<typeof Message.Type>, runs: ReadonlyArray<RunSummary>, selected: string | null) =>
	RunHistory(h, {
		props: { label: "Invoice sync runs", status: "ready", runs, selected, timeZone: "Europe/London" },
		onEmit: {
			RequestedOpen: ({ id }) => Message.OpenedRun({ id }),
			RequestedReplay: ({ ids }) => Message.ReplayedRuns({ ids }),
			RequestedStop: () => undefined,
			RequestedDelete: () => undefined,
			RequestedMore: () => undefined,
		},
	})
