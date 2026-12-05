import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { RunDetail, type RunStep, type RunSummary } from "../../../../src/Runs.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { only } from "../../../../src/Emit.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 40rem)", display: "flex", flexDirection: "column", gap: space.lg },
	said: { margin: 0, fontSize: font.sm, color: color.muted },
})

const run: RunSummary = {
	id: "run-88",
	title: "New lead intake",
	status: "failed",
	reason: "Step 3B.1, Send email: the Mail account’s sign-in expired.",
	trigger: "Form response",
	startedAt: "2026-11-30T13:42:00Z",
	durationMs: 1610,
	version: "v3",
	sideEffects: true,
	can: ["replay", "replayFromStart", "replayFromStep", "delete"],
}

const steps: ReadonlyArray<RunStep> = [
	{ id: "form", title: "1. New form response", status: "succeeded", output: '{\n  "name": "Tomas Reyes",\n  "company_size": "38"\n}' },
	{ id: "filter", title: "2. Only continue if Email exists", status: "succeeded", output: '{ "passed": true }' },
	{ id: "size", title: "3. Split by company size", status: "succeeded", output: '{ "path": "Everyone else" }' },
	{
		id: "reply", title: "3B.1. Send email", status: "failed", reason: "Mail refused the request: the sign-in expired on Nov 24.",
		input: '{\n  "To": "tomas@reyes.example",\n  "Subject": "Thanks for getting in touch, Tomas Reyes"\n}', fix: { label: "Reconnect Mail" },
	},
	{ id: "log", title: "4. Add row", status: "skipped", reason: "An earlier step failed" },
]

const Message = UiSchema.TaggedEnum({ Said: { text: Schema.String } })

export const FixAStep = Html.component({
	name: "FixAStep",
	model: Schema.String,
	message: Message,
}).make({
	init: () => "",
	update: { Said: (_$, { text }) => text },
	view: (h, said) =>
		h.div.attrs(sx(styles.frame)).children(
			RunDetail(h, {
				props: { run, steps, timeZone: "Europe/London", agentId: "run-fix-demo" },
				onEmit: only({
					RequestedFix: ({ step }) => Message.Said({ text: `The app reconnects the account for ${step}.` }),
					RequestedReplayFromStep: ({ step }) => Message.Said({ text: `The app replays from ${step}, reusing the steps before it.` }),
					RequestedReplay: ({ from }) => Message.Said({ text: `The app replays from ${from === "start" ? "the start" : "the failed step"}.` }),
				}),
			}),
			h.p.attrs({ role: "status", ...sx(styles.said) }).children(said),
		),
})

export const example = {
	title: "Fix a failed step",
	description: "The failed step says what went wrong and offers its fix; replay from it, or pick any step to run again from.",
	order: 2,
}
