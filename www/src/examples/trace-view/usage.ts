import type { Html } from "effect/ui/html"
import { type Span, TraceView } from "../../../../src/TraceView.ts"

export const RunTrace = <M>(h: Html.H<M>, spans: ReadonlyArray<Span>) =>
	TraceView(h, { props: { label: "Run trace", spans } })
