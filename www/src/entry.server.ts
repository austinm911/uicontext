// The server entry `HtmlServerVite` builds: `vite build` renders every page in `prerender` to static
// HTML with the same `Site` the browser hydrates, so crawlers and link previews read each page's
// content, title and description. Unknown paths prerender to `404.html`.
import { layerHttp } from "@effect/ui/html/HtmlServerHttp"
import { Effect, Layer } from "effect"
import { document } from "virtual:@effect/ui/document"
import * as AgentConfirm from "../../src/agent/AgentConfirm.ts"
import * as AgentPage from "../../src/agent/AgentPage.ts"
import { starters } from "../../scripts/starters.ts"
import { allow } from "./agent.config.ts"
import { stillSlugs } from "./landing/apps.ts"
import { fillStills, renderStill } from "./landing/still.server.ts"
import { allPaths } from "./pages.ts"
import { Site, SiteRoute } from "./Site.ts"
import { templateRoot } from "./templateRoots.ts"

let started = performance.now()
// The home page's cards far down show stills of their apps, rendered apart and put in here.
const page = (rendered: Parameters<typeof document>[0]) => {
	const html = document(rendered)
	if (!html.includes("data-app-island=")) return html
	console.log(`home page rendered in ${Math.round(performance.now() - started)}ms, beside every other page`)
	return fillStills(html)
}

export default layerHttp(Site, { routes: SiteRoute, document: page, budget: "5 seconds" }).pipe(
	Layer.provide(AgentPage.layer({ allow })),
	Layer.provide(AgentConfirm.layer()),
)

// Before any page renders: the stills, and the code of every app the home page shows, so the home
// page's own render waits on neither while every other page renders beside it.
export const prerender = Effect.promise(() =>
	Promise.all([...stillSlugs().map(renderStill), ...Object.keys(starters).map((slug) => templateRoot(slug).preload())])
).pipe(Effect.tap(Effect.sync(() => (started = performance.now()))), Effect.as([...allPaths, "/404"]))
