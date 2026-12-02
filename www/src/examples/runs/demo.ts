import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { RunHistory, type RunSummary } from "../../../../src/kit/Runs.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({
	frame: { inlineSize: "100%" },
})

const runs: ReadonlyArray<RunSummary> = [
	{
		id: "run-41",
		title: "New lead to CRM",
		status: "failed",
		reason: "The CRM refused the request: rate limit exceeded.",
		trigger: "Webhook",
		startedAt: "2026-11-29T15:02:00Z",
		durationMs: 4200,
		cost: { value: 2, unit: "tasks" },
		sideEffects: true,
		can: ["replay", "replayFromStart", "delete"],
	},
	{ id: "run-40", title: "New lead to CRM", status: "running", trigger: "Webhook", onBehalfOf: { id: "ada", name: "Ada Lovelace", kind: "person" }, startedAt: "2026-11-29T15:10:00Z", can: ["stop"] },
	{ id: "run-39", title: "Weekly digest", status: "succeeded", trigger: "Schedule", startedAt: "2026-11-28T09:00:00Z", durationMs: 2100, cost: { value: 3, unit: "tasks" }, can: ["replay", "delete"] },
	{ id: "run-38", title: "New lead to CRM", status: "skipped", reason: "Filtered: the lead has no email", trigger: "Webhook", startedAt: "2026-11-28T08:12:00Z", can: ["delete"] },
]

const Message = UiSchema.TaggedEnum({
	OpenedRun: { id: Schema.String },
	StoppedRun: { id: Schema.String },
	DeletedRuns: { ids: Schema.Array(Schema.String) },
})

export const AutomationRuns = Html.component({
	name: "AutomationRuns",
	model: Schema.Struct({ selected: Schema.NullOr(Schema.String), stopped: Schema.Array(Schema.String), deleted: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ selected: "run-41", stopped: [], deleted: [] }),
	update: {
		OpenedRun: ($, { id }) => $.evolve({ selected: id }),
		StoppedRun: ($, { id }) => $.evolve({ stopped: (s) => [...s, id] }),
		DeletedRuns: ($, { ids }) => $.evolve({ deleted: (d) => [...d, ...ids] }),
	},
	view: (h, { selected, stopped, deleted }) =>
		h.div.attrs(sx(styles.frame)).children(
			RunHistory(h, {
				props: {
					label: "Run history",
					status: "ready",
					timeZone: "Europe/London",
					selected,
					selectable: true,
					runs: runs
						.filter((run) => !deleted.includes(run.id))
						.map((run) => (stopped.includes(run.id) ? { ...run, status: "stopped", reason: "Stopped by you", can: ["replay", "delete"] } : run)),
				},
				onEmit: {
					RequestedOpen: ({ id }) => Message.OpenedRun({ id }),
					RequestedStop: ({ id }) => Message.StoppedRun({ id }),
					RequestedDelete: ({ ids }) => Message.DeletedRuns({ ids }),
					RequestedMore: () => undefined,
					RequestedReplay: () => undefined,
				},
			}),
		),
})

export const example = { title: "History", stage: "fill" }
