import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Decision, Diff } from "../../../../src/kit/Diff.ts"

const Message = UiSchema.TaggedEnum({ Decided: { hunk: Schema.String, decision: Decision } })

// the app keeps each change's decision; the diff asks, and shows what it's given
export const ProposedChange = (
	h: Html.H<typeof Message.Type>,
	change: { readonly before: string; readonly after: string; readonly decisions: Readonly<Record<string, Decision>> },
) =>
	Diff(h, {
		props: { id: "checkout", title: "src/checkout.ts", before: change.before, after: change.after, perHunk: true, decisions: change.decisions },
		onEmit: {
			RequestedDecide: ({ hunk, decision }) => Message.Decided({ hunk, decision }),
			RequestedDecideAll: () => undefined,
			RequestedComment: () => undefined,
			RequestedOpenComment: () => undefined,
		},
	})
