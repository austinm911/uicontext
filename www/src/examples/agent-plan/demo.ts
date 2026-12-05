import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Checklist, type Step, AgentPlan } from "../../../../src/kit/AgentPlan.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "A coding agent's run",
	description: "The plan beside the tool calls. Open a call for its input and result; a failed call says why at once and can run again.",
	order: 1,
}

const initial: ReadonlyArray<Step> = [
	{
		id: "s1",
		title: "Read src/auth/links.ts",
		status: "succeeded",
		duration: "0.2s",
		input: '{ "path": "src/auth/links.ts" }',
		result: "export const LINK_TTL = Duration.minutes(10)\n…48 more lines",
	},
	{
		id: "s2",
		title: "Searched for LINK_TTL",
		status: "succeeded",
		duration: "0.4s",
		input: '{ "query": "LINK_TTL", "glob": "src/**/*.ts" }',
		result: "src/auth/links.ts:4\nsrc/auth/links.test.ts:12\nsrc/mail/queue.ts:31",
	},
	{
		id: "s3",
		title: "Ran bun test src/auth",
		status: "failed",
		duration: "6.1s",
		input: "bun test src/auth",
		result: "✗ links > a late email still signs in\n  expected 200, got 410 Gone",
		error: "1 of 38 tests failed: a link sent 20 minutes ago is already expired.",
	},
	{ id: "s4", title: "Open a pull request", status: "queued" },
]

const Message = UiSchema.TaggedEnum({
	ClickedRetry: { step: Schema.String },
	CompletedRetry: { step: Schema.String },
})

// Stands in for running the tool again: two seconds, then it passes.
const RunAgain = Command.make("RunStepAgain", { args: { step: Schema.String } }, ({ step }) =>
	Effect.sleep("2 seconds").pipe(Effect.as(Message.CompletedRetry({ step }))),
)

const styles = stylex.create({
	frame: { display: "grid", gap: space.xl, inlineSize: "min(100%, 38rem)" },
})

export const AgentRun = Html.component({
	name: "AgentRun",
	model: Schema.Struct({ retried: Schema.Literals(["no", "running", "passed"]) }),
	message: Message,
}).make({
	init: () => ({ retried: "no" as const }),
	update: {
		ClickedRetry: ($, { step }) =>
			$.model.retried === "running" ? $.model : $.evolve({ retried: "running" }).run(RunAgain.make({ step })),
		CompletedRetry: ($) => $.evolve({ retried: "passed" }),
	},
	view: (h, model) => {
		const steps = initial.map((step): Step => {
			if (step.id !== "s3" || model.retried === "no") return step
			const { error: _, result: __, ...rest } = step
			return model.retried === "running"
				? { ...rest, status: "running", duration: "" }
				: { ...rest, status: "succeeded", duration: "5.8s", result: "✓ 38 passed" }
		})
		return h.div.attrs(sx(styles.frame)).children(
			Checklist(h, {
				label: "Plan",
				items: [
					{ id: "p1", label: "Find where link lifetime is set", status: "done" },
					{ id: "p2", label: "Raise it to 30 minutes and fix the tests", status: model.retried === "passed" ? "done" : "in-progress" },
					{ id: "p3", label: "Open a pull request", status: "not-started" },
				],
			}),
			AgentPlan(h, {
				key: "steps-demo",
				label: "Tool calls",
				steps,
				onRetry: (step) => Message.ClickedRetry({ step: step.id }),
			}),
		)
	},
})
