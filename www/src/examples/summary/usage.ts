import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import type { Citation } from "../../../../src/Cite.ts"
import { Summary, type SummaryStatus } from "../../../../src/Summary.ts"

const Message = UiSchema.TaggedEnum({
	RequestedThreadSummary: {},
	RequestedStopThreadSummary: {},
})

// your app runs the model: pass its status and text as they arrive, then the sources it used
export const ThreadSummary = (
	h: Html.H<typeof Message.Type>,
	run: { readonly status: SummaryStatus; readonly text: string; readonly sources: ReadonlyArray<Citation> },
) =>
	Summary(h, {
		props: { id: "thread-summary", title: "Summary", ...run },
		onEmit: {
			RequestedGenerate: () => Message.RequestedThreadSummary(),
			RequestedRegenerate: () => Message.RequestedThreadSummary(),
			RequestedStop: () => Message.RequestedStopThreadSummary(),
			RequestedOpenSource: () => undefined,
		},
	})
