import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { AutomationRuns } from "../../../src/blocks/AutomationRuns.ts"
import { RunSummary, type RunStep } from "../../../src/kit/Runs.ts"

const runs: ReadonlyArray<RunSummary> = [
	{ id: "run-42", title: "Sync customer records", status: "failed", trigger: "Webhook", startedAt: "2026-11-30T09:42:00Z", durationMs: 4200, reason: "The destination returned a rate limit error.", can: ["replay", "delete"], sideEffects: true },
	{ id: "run-41", title: "Publish the usage report", status: "running", trigger: "Schedule", startedAt: "2026-11-30T09:40:00Z", can: ["stop"] },
	{ id: "run-40", title: "Send the team digest", status: "succeeded", trigger: "Schedule", startedAt: "2026-11-30T09:00:00Z", durationMs: 2100, can: ["delete"] },
	{ id: "run-39", title: "Import partner leads", status: "succeeded", trigger: "Webhook", startedAt: "2026-11-30T08:55:00Z", durationMs: 1600, can: ["delete"] },
]
const steps: Readonly<Record<string, ReadonlyArray<RunStep>>> = {
	"run-42": [
		{ id: "read", title: "Read incoming records", status: "succeeded", durationMs: 450, output: '{ "records": 12 }' },
		{ id: "write", title: "Update destination", status: "failed", durationMs: 3750, output: '{ "status": 429, "retryAfter": 60 }' },
	],
	"run-41": [{ id: "report", title: "Calculate workspace usage", status: "running" }],
	"run-40": [{ id: "send", title: "Send the digest", status: "succeeded", durationMs: 2100 }],
	"run-39": [{ id: "import", title: "Import new leads", status: "succeeded", durationMs: 1600 }],
}
const Message = UiSchema.TaggedEnum({ Replayed: { ids: Schema.Array(Schema.String) }, Stopped: { id: Schema.String }, Deleted: { ids: Schema.Array(Schema.String) } })

export const AutomationRunsPreview = Html.component({
	name: "AutomationRunsPreview",
	model: Schema.Struct({ runs: Schema.Array(RunSummary), nextRun: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ runs, nextRun: 43 }),
	update: {
		Replayed: ($, { ids }) => {
			const sources = $.model.runs.filter(({ id }) => ids.includes(id))
			const replays = sources.map((run, index): RunSummary => ({
				id: `run-${$.model.nextRun + index}`, title: run.title, status: "running", trigger: "Replay",
				startedAt: "2026-11-30T09:45:00Z", can: ["stop"], sideEffects: run.sideEffects,
			}))
			return $.evolve({ runs: (runs) => [...replays, ...runs], nextRun: (nextRun) => nextRun + replays.length })
		},
		Stopped: ($, { id }) => $.evolve({ runs: (runs) => runs.map((run) => run.id === id ? { ...run, status: "stopped", can: ["replay", "delete"] } : run) }),
		Deleted: ($, { ids }) => $.evolve({ runs: (runs) => runs.filter(({ id }) => !ids.includes(id)) }),
	},
	view: (h, { runs }) => AutomationRuns(h, {
		props: { workspace: "Fieldwork / Operations", runs, steps, timeZone: "UTC" },
		onEmit: {
			RequestedOpen: () => undefined,
			RequestedReplay: ({ ids }) => Message.Replayed({ ids }),
			RequestedStop: ({ id }) => Message.Stopped({ id }),
			RequestedDelete: ({ ids }) => Message.Deleted({ ids }),
			RequestedMore: () => undefined,
		},
	}),
})
