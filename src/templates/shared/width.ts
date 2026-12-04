import { Mount } from "@effect/ui"
import { Effect, Queue, Schema, Stream } from "effect"

// Some choices can't be CSS alone: whether a panel sits beside the page or opens as a modal sheet
// changes focus and what's in the tree, not only the layout. This mount watches its element's width
// and reports whether it's at least `at` pixels wide: once on mount, then only on a crossing, never
// per pixel. Map the result to a message: `TrackWidth({ at: 1000 }).pipe(Mount.map(toMessage))`.

export const TrackWidth = Mount.makeStream("TrackWidth", { args: { at: Schema.Number } }, (node: HTMLElement, { at }) =>
	Stream.callback<boolean>((queue) =>
		Effect.acquireRelease(
			Effect.sync(() => {
				let last: boolean | undefined
				const check = (width: number) => {
					const wide = width >= at
					if (wide === last) return
					last = wide
					Queue.offerUnsafe(queue, wide)
				}
				// its layout width, as the observer reports it: a scaled-down preview is still the page's full width
				check(node.offsetWidth)
				const observer = new ResizeObserver((entries) => {
					for (const entry of entries) check(entry.contentRect.width)
				})
				observer.observe(node)
				return observer
			}),
			(observer) => Effect.sync(() => observer.disconnect()),
		),
	))
