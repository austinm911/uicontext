import type { Html } from "effect/ui/html"
import { RetrievalResults, type RetrievedChunk } from "../../../../src/RetrievalResults.ts"

export const Sources = <M>(h: Html.H<M>, query: string, chunks: ReadonlyArray<RetrievedChunk>, onExclude: (ids: ReadonlyArray<string>) => M) =>
	RetrievalResults(h, {
		props: { label: "Sources for this answer", query, chunks, cutoff: 0.7 },
		onEmit: { RequestedChange: ({ value }) => onExclude(value) },
	})
