import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { CheckRun, Checks, checksSummary } from "../../../../src/Checks.ts"
import { sx, liveRegion } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "A failed check, re-run",
	description: "Turn on Auto-merge, then Re-run the failed check: it runs for a moment, passes, and the branch merges by itself.",
}

const Message = UiSchema.TaggedEnum({
	RequestedRerunChecks: { check: Schema.String },
	CompletedRerun: { check: Schema.String },
	RequestedAutoFixChecks: { on: Schema.Boolean },
	RequestedAutoMergeChecks: { on: Schema.Boolean },
})

// stands in for CI: two seconds, then it passes
const Rerun = Command.make("RerunCheck", { args: { check: Schema.String } }, ({ check }) =>
	Effect.sleep("2 seconds").pipe(Effect.as(Message.CompletedRerun({ check }))))

const styles = stylex.create({
	frame: { display: "grid", gap: space.md, inlineSize: "min(100%, 30rem)" },
	merged: { margin: 0, fontSize: font.sm, fontWeight: 500, color: color.done },
})

const initial: ReadonlyArray<CheckRun> = [
	{ name: "Typecheck", status: "passed", required: true, duration: 41_000 },
	{ name: "Lint", status: "passed", required: true, duration: 18_000 },
	{ name: "Unit tests", status: "failed", required: true, duration: 96_000, description: "InvoicesTable › keeps the page after sorting", href: "#unit-tests" },
	{ name: "Preview deploy", status: "pending" },
	{ name: "End-to-end", status: "skipped", description: "Runs on release branches only" },
]

export const BranchChecks = Html.component({
	name: "BranchChecks",
	model: Schema.Struct({ checks: Schema.Array(CheckRun), autoFix: Schema.Boolean, autoMerge: Schema.Boolean, merged: Schema.Boolean, outcome: Schema.NullOr(Outcome) }),
	message: Message,
}).make({
	init: () => ({ checks: initial, autoFix: false, autoMerge: false, merged: false, outcome: null }),
	update: {
		RequestedRerunChecks: ($, { check }) => $.evolve({
			outcome: { _tag: "Pending", request: `rerun:${check}` },
			checks: (cs) => cs.map((c) => (c.name === check ? { name: c.name, status: "pending" as const, required: true } : c)),
		}).run(Rerun.make({ check })),
		CompletedRerun: ($, { check }) => {
			const checks = $.model.checks.map((c): CheckRun => (c.name === check || c.status === "pending"
				? { name: c.name, status: "passed", duration: 88_000, ...(c.required === undefined ? {} : { required: c.required }) }
				: c))
			const green = checksSummary(checks.filter((c) => c.required === true)).state === "passed"
			return $.evolve({ checks, outcome: { _tag: "Accepted", request: `rerun:${check}` }, merged: green && $.model.autoMerge })
		},
		RequestedAutoFixChecks: ($, { on }) => $.evolve({ autoFix: on }),
		RequestedAutoMergeChecks: ($, { on }) => $.evolve({ autoMerge: on, merged: on && checksSummary($.model.checks.filter((c) => c.required === true)).state === "passed" }),
	},
	view: (h, model) => h.div.attrs(sx(styles.frame)).children(
		Checks(h, {
			props: { id: "512", checks: model.checks, autoFix: model.autoFix, autoMerge: model.autoMerge, can: model.merged ? [] : ["rerun", "auto"], outcome: model.outcome, label: "Checks on #512" },
			onEmit: {
				RequestedRerun: ({ check }) => Message.RequestedRerunChecks({ check }),
				RequestedAutoFix: ({ on }) => Message.RequestedAutoFixChecks({ on }),
				RequestedAutoMerge: ({ on }) => Message.RequestedAutoMergeChecks({ on }),
			},
		}),
		h.p.attrs({ role: "status", ...sx(liveRegion.quiet, styles.merged) }).children(model.merged ? "Merged into main." : null),
	),
})
