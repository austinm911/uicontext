import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import type { Outcome } from "../../../../src/domain/Outcome.ts"
import { type CheckRun, Checks } from "../../../../src/kit/Checks.ts"

const Message = UiSchema.TaggedEnum({
	RequestedRerunChecks: { check: Schema.String },
	RequestedAutoFixChecks: { on: Schema.Boolean },
	RequestedAutoMergeChecks: { on: Schema.Boolean },
})

// the code host owns the checks; answer a re-run through `outcome` with request `rerun:<name>`
export const BranchChecks = (h: Html.H<typeof Message.Type>, checks: ReadonlyArray<CheckRun>, auto: { readonly fix: boolean; readonly merge: boolean }, outcome: Outcome | null) =>
	Checks(h, {
		props: { id: "512", checks, autoFix: auto.fix, autoMerge: auto.merge, can: ["rerun", "auto"], outcome },
		onEmit: {
			RequestedRerun: ({ check }) => Message.RequestedRerunChecks({ check }),
			RequestedAutoFix: ({ on }) => Message.RequestedAutoFixChecks({ on }),
			RequestedAutoMerge: ({ on }) => Message.RequestedAutoMergeChecks({ on }),
		},
	})
