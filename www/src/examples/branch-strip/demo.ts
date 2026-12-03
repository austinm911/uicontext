import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { BranchStrip } from "../../../../src/kit/BranchStrip.ts"
import { CheckRun, Checks, checksSummary } from "../../../../src/kit/Checks.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "From branch to merge",
	description: "Update the branch, Create PR, open the checks while they run, then Merge once they pass.",
}

const Stage = Schema.Literals(["behind", "ready", "checking", "open", "merged"])

const Message = UiSchema.TaggedEnum({
	ClickedUpdate: {},
	ClickedCreatePullRequest: {},
	ClickedMerge: {},
	ToggledChecks: { open: Schema.Boolean },
	CompletedCheck: { index: Schema.Number },
	RequestedAutoMergeChecks: { on: Schema.Boolean },
})

const names = ["Typecheck", "Lint", "Unit tests", "Preview deploy"] as const

// stands in for CI: each check takes a moment
const RunCheck = Command.make("RunBranchCheck", { args: { index: Schema.Number } }, ({ index }) =>
	Effect.sleep(`${900 + index * 300} millis`).pipe(Effect.as(Message.CompletedCheck({ index }))))

const styles = stylex.create({ frame: { display: "grid", gap: space.md, inlineSize: "min(100%, 40rem)" } })

export const BranchToMerge = Html.component({
	name: "BranchToMerge",
	model: Schema.Struct({ stage: Stage, checks: Schema.Array(CheckRun), checksOpen: Schema.Boolean, autoMerge: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ stage: "behind" as const, checks: [], checksOpen: false, autoMerge: false }),
	update: {
		ClickedUpdate: ($) => $.evolve({ stage: "ready" }),
		ClickedCreatePullRequest: ($) => $.evolve({
			stage: "checking",
			checks: names.map((name) => ({ name, status: "pending" as const, ...(name === "Preview deploy" ? {} : { required: true }) })),
		}).run(RunCheck.make({ index: 0 })),
		CompletedCheck: ($, { index }) => {
			const checks = $.model.checks.map((c, i): CheckRun => (i === index ? { ...c, status: "passed", duration: 20_000 + i * 17_000 } : c))
			const done = index + 1 >= names.length
			const step = $.evolve({ checks, stage: done ? ($.model.autoMerge ? "merged" : "open") : "checking" })
			return done ? step : step.run(RunCheck.make({ index: index + 1 }))
		},
		ClickedMerge: ($) => (checksSummary($.model.checks).state === "passed" ? $.evolve({ stage: "merged", checksOpen: false }) : $.model),
		ToggledChecks: ($, { open }) => $.evolve({ checksOpen: open }),
		RequestedAutoMergeChecks: ($, { on }) => $.evolve({ autoMerge: on }),
	},
	view: (h, model) => {
		const pr = model.stage === "checking" || model.stage === "open" || model.stage === "merged"
		const green = checksSummary(model.checks).state === "passed"
		return h.div.attrs(sx(styles.frame)).children(BranchStrip(h, {
			id: "example", base: "main", head: "maya/settings-dark-mode", additions: 85, deletions: 12,
			sync: model.stage === "behind" ? { state: "behind", commits: 2 } : null,
			...(model.stage === "behind" ? { syncAction: { label: "Update", pressed: Message.ClickedUpdate() } } : {}),
			pullRequest: pr ? { number: 514, state: model.stage === "merged" ? "merged" : "open" } : null,
			checks: model.checks,
			checksOpen: model.checksOpen,
			toggledChecks: (open) => Message.ToggledChecks({ open }),
			checksPanel: [Checks(h, {
				props: { id: "514", checks: model.checks, autoMerge: model.autoMerge, can: model.stage === "merged" ? [] : ["auto"], label: "Checks on #514" },
				onEmit: { RequestedRerun: () => undefined, RequestedAutoFix: () => undefined, RequestedAutoMerge: ({ on }) => Message.RequestedAutoMergeChecks({ on }) },
			})],
			actions: [
				!pr && Button(h, { size: "sm", tone: "primary" }).disabled(model.stage === "behind").on("click", Message.ClickedCreatePullRequest()).children("Create PR"),
				pr && model.stage !== "merged" && Button(h, { size: "sm", ...(green ? { tone: "primary" as const } : {}) }).disabled(!green).on("click", Message.ClickedMerge())
					.children(green ? "Merge" : model.autoMerge ? "Merging when green" : "Merge"),
				model.stage === "merged" && Button(h, { size: "sm" }).disabled(true).children("Merged #514"),
			],
		}))
	},
})
