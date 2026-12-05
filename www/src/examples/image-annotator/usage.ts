import type { Html } from "effect/ui/html"
import { ImageAnnotator, type ImageNote } from "../../../../src/ImageAnnotator.ts"

export const Review = <M>(h: Html.H<M>, src: string, notes: ReadonlyArray<ImageNote>, onAdd: (x: number, y: number, text: string) => M, onResolve: (id: string, resolved: boolean) => M) =>
	ImageAnnotator(h, {
		props: { label: "Design review", src, alt: "The design under review", notes },
		onEmit: {
			RequestedAdd: ({ x, y, text }) => onAdd(x, y, text),
			RequestedResolve: ({ id, resolved }) => onResolve(id, resolved),
		},
	})
