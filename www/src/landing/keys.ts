import { HtmlSubscription } from "@effect/ui/html"
import { Effect, Layer } from "effect"

// Several live apps share the landing page, and each listens for its shortcuts on the document. Each
// app hears key presses only while focus is inside it, and the page (its search on ⌘K) only while focus
// is outside every app. Other document and window events reach everyone.

type GlobalEvents = HtmlSubscription.GlobalEvents

const keyEvents: ReadonlySet<string> = new Set(["keydown", "keyup", "keypress"])
/** The page's own source, which an app's scoped source wraps instead of the page's filtered one. */
const unscoped = Symbol.for("uicontext/unscoped-events")

/** The app focus is in: the `data-app-island` of the nearest app around the focused element. */
export const focusedApp = (): string | undefined =>
	typeof document === "undefined" ? undefined : document.activeElement?.closest("[data-app-island]")?.getAttribute("data-app-island") ?? undefined

const filtered = (parent: GlobalEvents, hears: () => boolean): GlobalEvents => {
	const base = (parent as { readonly [unscoped]?: GlobalEvents })[unscoped] ?? parent
	return {
		[unscoped]: base,
		listen: (target, event, options, listener) =>
			base.listen(target, event, options, target === "document" && keyEvents.has(event)
				? (payload, preventDefault) => { if (hears()) listener(payload, preventDefault) }
				: listener),
	} as GlobalEvents
}

/** Key presses reach the page only while focus is outside every app on it. */
export const pageKeys: Layer.Layer<never> = Layer.effect(
	HtmlSubscription.GlobalEvents,
	Effect.map(Effect.service(HtmlSubscription.GlobalEvents), (parent) => filtered(parent, () => focusedApp() === undefined)),
)

/** Key presses reach the app `id` only while focus is inside it. */
export const appKeys = (parent: GlobalEvents, id: string): GlobalEvents => filtered(parent, () => focusedApp() === id)
