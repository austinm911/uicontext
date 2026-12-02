import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { RunDetail, type RunStep, type RunSummary } from "../../../../src/kit/Runs.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 40rem)" },
})

const run: RunSummary = {
	id: "run-41",
	title: "New lead to CRM",
	status: "failed",
	reason: "The CRM refused the request: rate limit exceeded.",
	trigger: "Webhook",
	startedAt: "2026-11-29T15:02:00Z",
	durationMs: 4200,
	cost: { value: 2, unit: "tasks" },
	can: ["replay", "replayFromStart"],
}

const steps: ReadonlyArray<RunStep> = [
	{ id: "read", title: "Read the lead", status: "succeeded", durationMs: 300, output: '{ "name": "Grace Hopper", "email": "grace@example.com" }' },
	{ id: "enrich", title: "Look the company up on the web", status: "refused", reason: "Web access is off for this automation", reasonHref: "#settings" },
	{ id: "create", title: "Create the contact", status: "failed", reason: "Rate limit exceeded", durationMs: 3900 },
]

export const FailedRun = Html.component({
	name: "FailedRun",
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		h.div.attrs(sx(styles.frame)).children(
			RunDetail(h, {
				props: { run, steps, timeZone: "Europe/London" },
				onEmit: { RequestedReplay: () => undefined, RequestedReplayFromStep: () => undefined, RequestedFix: () => undefined, RequestedStop: () => undefined },
			}),
		),
})

export const example = { title: "A failed run", description: "One run opened: each step with its input, output and the error that stopped it.", order: 1 }
