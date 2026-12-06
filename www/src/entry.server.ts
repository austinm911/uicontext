// The server entry `HtmlServerVite` builds: `vite build` renders every page in `prerender` to static
// HTML with the same `Site` the browser hydrates, so crawlers and link previews read each page's
// content, title and description. Unknown paths prerender to `404.html`.
import { Router } from "effect/ui"
import { HtmlServer } from "effect/ui/html"
import { layerHttp } from "effect/ui/html/HtmlServerHttp"
import { Context, Effect, Layer, Scope } from "effect"
import * as HttpRouter from "effect/http/HttpRouter"
import * as HttpServerResponse from "effect/http/HttpServerResponse"
import { document } from "virtual:effect/ui/document"
import { starters } from "../../scripts/starters.ts"
import * as AgentConfirm from "../../src/agent/AgentConfirm.ts"
import * as AgentPage from "../../src/agent/AgentPage.ts"
import { allow } from "./agent.config.ts"
import { deferredStill, stillPath, stillSlugs } from "./landing/apps.ts"
import { nestAppHeadingsHtml } from "./landing/headings.ts"
import { fillStills, renderStill, stillFile } from "./landing/still.server.ts"
import { allPaths, twinPaths } from "./pages.ts"
import { Site, SiteRoute } from "./Site.ts"
import { templateRoot } from "./templateRoots.ts"
import { llmsPaths, twinAt, twinFiles } from "./twins.ts"

/**
 * The home page renders seven apps in full while the build renders every other page beside it: about
 * 6 seconds on a CI runner. Its budget is twice that, so no app ships its loading state; every other
 * page keeps the site's budget.
 */
const HOME_BUDGET = "12 seconds"

/** The home page, with stills of the apps further down put into their cards. */
const Home = HttpRouter.use(Effect.fnUntraced(function* (router) {
	const services = Context.omit(Scope.Scope)(yield* Effect.context())
	const render = HtmlServer.renderToHtml(Site, Router.props(SiteRoute), { budget: HOME_BUDGET })
	yield* router.add("GET", "/", (request) =>
		render.pipe(
			Effect.provide(Router.static({ routes: SiteRoute, url: request.url })),
			Effect.provideContext(services),
			Effect.map((rendered) => HttpServerResponse.text(nestAppHeadingsHtml(fillStills(document(rendered))), { contentType: "text/html" })),
		))
}))

/** The stills the home page loads once it has loaded: the app's HTML, for the card's shadow root. */
const Stills = HttpRouter.use((router) =>
	router.add("GET", "/stills/:slug", (request) => {
		const slug = new URL(request.url, "http://localhost").pathname.split("/").at(-1) ?? ""
		return Effect.promise(() => (deferredStill(slug) ? stillFile(slug) : Promise.resolve(""))).pipe(
			Effect.map((html) => html === "" ? HttpServerResponse.text("Not found", { status: 404 }) : HttpServerResponse.text(html, { contentType: "text/html" })),
		)
	}))

/** Each page's Markdown twin, `/llms.txt` and the full files. A build makes them once; dev, on each request. */
let twins: Promise<ReadonlyMap<string, string>> | undefined
const twinsNow = () => (import.meta.env.DEV ? twinFiles() : (twins ??= twinFiles()))

const Twins = HttpRouter.use(Effect.fnUntraced(function* (router) {
	for (const path of [...twinPaths, ...llmsPaths]) {
		const contentType = path.endsWith(".md") ? "text/markdown; charset=utf-8" : "text/plain; charset=utf-8"
		// in dev a twin builds alone, so it follows edits without building every other one
		const text = () => (import.meta.env.DEV && path.endsWith(".md") ? twinAt(path) : twinsNow().then((files) => files.get(path)))
		// every twin and text file path starts with a slash
		yield* router.add("GET", path as `/${string}`, () =>
			Effect.promise(text).pipe(Effect.map((body) => body === undefined
				? HttpServerResponse.text("Not found", { status: 404 })
				: HttpServerResponse.text(body, { contentType }))))
	}
}))

export default Layer.mergeAll(Home, Stills, Twins, layerHttp(Site, { routes: SiteRoute, document, budget: "5 seconds" })).pipe(
	Layer.provide(AgentPage.layer({ allow })),
	Layer.provide(AgentConfirm.layer()),
)

// Before any page renders: the stills, and the code of every app the home page shows, so the home
// page's render waits on neither while every other page renders beside it.
export const prerender = Effect.promise(() =>
	Promise.all([...stillSlugs().map(renderStill), ...Object.keys(starters).map((slug) => templateRoot(slug).preload())])
).pipe(
	Effect.andThen(Effect.promise(() => twinsNow().then((files) => [...files.keys()]))),
	// a twin prerenders to `<path>.html`; the build then drops the `.html` (vite.config.ts)
	Effect.map((texts) => [...allPaths, ...stillSlugs().filter(deferredStill).map(stillPath), ...texts, "/404"]),
)
