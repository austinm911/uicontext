import type { Html } from "effect/ui/html"
import { type AnnotationSpan, TextAnnotator } from "../../../../src/TextAnnotator.ts"

export const Labeling = <M>(h: Html.H<M>, text: string, spans: ReadonlyArray<AnnotationSpan>, onChange: (spans: ReadonlyArray<AnnotationSpan>) => M) =>
	TextAnnotator(h, {
		props: {
			label: "Document",
			text,
			labels: [{ id: "person", name: "Person" }, { id: "org", name: "Organization" }],
			value: spans,
		},
		onEmit: { RequestedChange: ({ value }) => onChange(value) },
	})
