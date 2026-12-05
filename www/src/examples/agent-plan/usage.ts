import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { type Step, AgentPlan } from "../../../../src/kit/AgentPlan.ts"

const Message = UiSchema.TaggedEnum({ ClickedRetryStep: { step: Schema.String } })

// your app maps each tool call of the run to a step: its status, input and result as text
export const ToolCalls = (h: Html.H<typeof Message.Type>, steps: ReadonlyArray<Step>) =>
	AgentPlan(h, {
		key: "run-218",
		label: "What the agent did",
		steps,
		onRetry: (step) => Message.ClickedRetryStep({ step: step.id }),
	})
