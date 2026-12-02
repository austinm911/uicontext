import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import type { Outcome } from "../../../../src/domain/Outcome.ts"
import { ToolRules, type ToolRule } from "../../../../src/kit/Rules.ts"

const Message = UiSchema.TaggedEnum({
	RequestedToolMode: { id: Schema.String, mode: Schema.String },
	RequestedToolReset: { id: Schema.String },
})

// your app saves each change, answers with an outcome per tool id, and passes the new rules back
export const AgentToolRules = (
	h: Html.H<typeof Message.Type>,
	rules: ReadonlyArray<ToolRule>,
	outcomes: ReadonlyArray<Outcome>,
) =>
	ToolRules(h, {
		props: { label: "Tools", rules, outcomes, can: ["edit"] },
		onEmit: {
			RequestedMode: ({ id, mode }) => Message.RequestedToolMode({ id, mode }),
			RequestedReset: ({ id }) => Message.RequestedToolReset({ id }),
		},
	})
