import type { Html } from "effect/ui/html"
import { EvalCompare, type EvalCase, type Verdicts } from "../../../../src/EvalCompare.ts"

export const PromptCompare = <M>(h: Html.H<M>, cases: ReadonlyArray<EvalCase>, verdicts: Verdicts, onJudge: (verdicts: Verdicts) => M) =>
	EvalCompare(h, {
		props: {
			label: "Prompt v7 against v8",
			variants: [{ id: "v7", name: "Prompt v7" }, { id: "v8", name: "Prompt v8" }],
			cases,
			value: verdicts,
		},
		onEmit: { RequestedChange: ({ value }) => onJudge(value) },
	})
