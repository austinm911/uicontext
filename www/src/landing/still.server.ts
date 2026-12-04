import { HtmlServer } from "@effect/ui/html"
import { Effect } from "effect"
import { starters } from "../../../scripts/starters.ts"
import { SampleLatency } from "../../../src/templates/shared/sample.ts"
import { loadTemplate } from "../templateRoots.ts"
import { deferredStill, previewProps } from "./apps.ts"
import { compact } from "./compact.ts"

// A card far down the home page shows its app's first screen as a still: the server renders the app
// on its own, keeps what the frame shows, and puts it in the card's shadow root. Nothing in it
// hydrates, so the page ships no state for it; the card builds the live app when it nears the
// viewport. A shadow root survives hydration of the element around it.

const stills = new Map<string, Promise<string>>()

/** Renders `slug`'s app once, for every page that asks. */
export const renderStill = (slug: string): Promise<string> => {
	const known = stills.get(slug)
	if (known !== undefined) return known
	const template = starters[slug]
	const rendered = loadTemplate(slug)
		.then((Root) =>
			Effect.runPromise(
				HtmlServer.renderToHtml(Root as never, (template === undefined ? {} : previewProps(template)) as never, { budget: "5 seconds" }).pipe(
					Effect.provideService(SampleLatency, 0),
				) as Effect.Effect<HtmlServer.Rendered<unknown>>,
			))
		.then(({ html }) => compact(html))
		.catch(() => "")
	stills.set(slug, rendered)
	return rendered
}

const ready = new Map<string, string>()

/** A deferred still on its own, for the page to load after it has loaded. */
export const stillFile = (slug: string) => renderStill(slug)
/** Waits for `slug`'s still, so the page that shows it can be filled in without waiting. */
export const awaitStill = (slug: string) => renderStill(slug).then((html) => void ready.set(slug, html))

const host = /<div([^>]*?) data-app-still="([^"]+)"([^>]*)><\/div>/gu

/** Puts each still into its card, inside a shadow root that links the page's stylesheets. */
export const fillStills = (page: string): string => {
	if (!page.includes("data-app-still=")) return page
	const sheets = (page.match(/<link[^>]*rel="stylesheet"[^>]*>/gu) ?? []).join("")
	return page.replace(host, (whole, before: string, slug: string, after: string) => {
		const still = ready.get(slug)
		if (still === undefined || still === "" || deferredStill(slug)) return whole
		return `<div${before} data-app-still="${slug}"${after}><template shadowrootmode="open">${sheets}${still}</template></div>`
	})
}
