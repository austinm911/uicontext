import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { InlineAi, type InlineAiStatus } from "../../../../src/kit/InlineAi.ts"

const Message = UiSchema.TaggedEnum({
	RequestedRewrite: { prompt: Schema.String },
	KeptRewrite: { option: Schema.String },
	DiscardedRewrite: {},
	StoppedRewrite: {},
})

// your app runs the model and owns the document: pass the run's status and text, and write the
// answer into the document only on Keep
export const RewriteSelection = (
	h: Html.H<typeof Message.Type>,
	selection: string,
	run: { readonly status: InlineAiStatus; readonly result: string },
) =>
	InlineAi(h, {
		props: { id: "rewrite", original: selection, ...run },
		onEmit: {
			RequestedGenerate: ({ prompt }) => Message.RequestedRewrite({ prompt }),
			RequestedRetry: ({ prompt }) => Message.RequestedRewrite({ prompt }),
			RequestedKeep: ({ option }) => Message.KeptRewrite({ option }),
			RequestedDiscard: () => Message.DiscardedRewrite(),
			RequestedStop: () => Message.StoppedRewrite(),
		},
	})
