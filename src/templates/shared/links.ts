import { Mount } from "@effect/ui"
import { Effect, Option, Queue, Stream } from "effect"

// Templates link with plain anchors and printed routes. Under the browser's Router that is all it
// takes; inside a page that already has a Router of its own (a docs preview, a dashboard tile), the
// template runs on an in-memory Router and this mount follows its links: a plain left click on an
// anchor whose href the template's routes parse is cancelled and reported, and the root pushes the
// route. Anything else (a modifier key, `target`, `download`, another site's URL) is left to the
// browser.

interface Routes {
	readonly parse: (url: string) => Option.Option<unknown>
}

/** A mount that reports each followed link the routes parse, as its href. */
export const followLinks = <M>(name: string, routes: Routes, followed: (href: string) => M) =>
	Mount.makeStream(name, {}, (node: HTMLElement) =>
		Stream.callback<M>((queue) =>
			Effect.acquireRelease(
				Effect.sync(() => {
					const click = (event: MouseEvent) => {
						if (event.defaultPrevented || event.button !== 0) return
						if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
						const anchor = event.composedPath().find((target): target is HTMLAnchorElement =>
							target instanceof HTMLAnchorElement && target.hasAttribute("href"))
						if (anchor === undefined || anchor.hasAttribute("download")) return
						const target = anchor.getAttribute("target")
						if (target !== null && target !== "" && target !== "_self") return
						const url = new URL(anchor.getAttribute("href")!, document.baseURI)
						if (url.origin !== location.origin) return
						const href = url.pathname + url.search + url.hash
						if (Option.isNone(routes.parse(href))) return
						event.preventDefault()
						Queue.offerUnsafe(queue, followed(href))
					}
					node.addEventListener("click", click)
					return () => node.removeEventListener("click", click)
				}),
				(cleanup) => Effect.sync(cleanup),
			),
		),
	)
