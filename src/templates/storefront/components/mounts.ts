import { Mount } from "effect/ui"
import { Effect, Queue, Schema, Stream } from "effect"
import { varName } from "../../../Sx.ts"
import { zoomVars } from "./shop.stylex.ts"

// What the shop needs from the page itself: whether the main Add button is on screen (the phone's
// sticky bar shows when it isn't), the pointer's spot over a picture for the zoom, and moving focus
// to a field that a message points at.

/** Reports whether the element is on screen: once on mount, then on each change. */
export const WatchVisible = Mount.makeStream("Store.WatchVisible", {}, (node: HTMLElement) =>
	Stream.callback<boolean>((queue) =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const observer = new IntersectionObserver((entries) => {
					for (const entry of entries) Queue.offerUnsafe(queue, entry.isIntersecting)
				})
				observer.observe(node)
				return observer
			}),
			(observer) => Effect.sync(() => observer.disconnect()),
		)))

/**
 * Follows the pointer over a picture and writes where it is, as percentages, to `zoomVars.x` and
 * `zoomVars.y` on the element, so the zoomed picture grows from the spot under the pointer. Only a
 * fine pointer zooms; touch opens the full-screen view instead.
 */
export const TrackZoom = Mount.makeStream("Store.TrackZoom", {}, (node: HTMLElement) =>
	Stream.callback<never>(() =>
		Effect.acquireRelease(
			Effect.sync(() => {
				let frame = 0
				const move = (event: PointerEvent) => {
					if (event.pointerType !== "mouse") return
					const box = node.getBoundingClientRect()
					const x = ((event.clientX - box.left) / box.width) * 100
					const y = ((event.clientY - box.top) / box.height) * 100
					cancelAnimationFrame(frame)
					frame = requestAnimationFrame(() => {
						// the lens waits for the pointer to move: arriving from a click with it already there
						// shows the whole picture first
						node.style.setProperty(varName(zoomVars.scale), "2")
						node.style.setProperty(varName(zoomVars.x), `${Math.max(0, Math.min(100, x)).toFixed(1)}%`)
						node.style.setProperty(varName(zoomVars.y), `${Math.max(0, Math.min(100, y)).toFixed(1)}%`)
					})
				}
				const leave = () => {
					cancelAnimationFrame(frame)
					node.style.removeProperty(varName(zoomVars.scale))
				}
				node.addEventListener("pointermove", move, { passive: true })
				node.addEventListener("pointerleave", leave, { passive: true })
				return () => {
					cancelAnimationFrame(frame)
					node.removeEventListener("pointermove", move)
					node.removeEventListener("pointerleave", leave)
				}
			}),
			(cleanup) => Effect.sync(cleanup),
		)))

/**
 * Scrolls the shop back to the top when the page changes. The shop scrolls inside its own frame, so
 * a docs preview behaves as the full window does; a change of filters or variant keeps the place.
 */
export const ScrollToTop = Mount.makeStream("Store.ScrollToTop", { args: { page: Schema.String } }, (node: HTMLElement, _first, changes) =>
	Stream.drop(changes, 1).pipe(
		Stream.changesWith((a, b) => a.page === b.page),
		Stream.tap(() => Effect.sync(() => node.scrollTo({ top: 0 }))),
		Stream.drain,
	))

/** Where a page last asked focus to go: the id of an element inside it, and a count of asks. */
export const FocusAsk = Schema.Struct({ asked: Schema.Number, id: Schema.String })
export const noFocusAsk: typeof FocusAsk.Type = { asked: 0, id: "" }
/** The next ask, for `$.evolve({ focus: askFocus(id) })`. */
export const askFocus = (id: string) => (ask: typeof FocusAsk.Type): typeof FocusAsk.Type => ({ asked: ask.asked + 1, id })

/** On each ask, brings the element with its id into view and focuses it, or its first control. */
export const FocusById = Mount.makeStream("store/FocusById", { args: { ask: FocusAsk } }, (node: HTMLElement, _args, changes) =>
	Stream.drop(changes, 1).pipe(
		Stream.tap(({ ask }) => Effect.sync(() => {
			const element = node.querySelector<HTMLElement>(`#${CSS.escape(ask.id)}`)
			const target = element?.matches("button, input, select, textarea, a[href], [tabindex]") === true
				? element
				: element?.querySelector<HTMLElement>("input:checked, input:not([type=hidden]), button, select, textarea")
			element?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
			target?.focus({ preventScroll: true })
		})),
		Stream.drain,
	))
