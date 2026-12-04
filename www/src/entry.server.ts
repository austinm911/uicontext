// The server entry `HtmlServerVite` builds: `vite build` renders every page in `prerender` to static
// HTML with the same `Site` the browser hydrates, so crawlers and link previews read each page's
// content, title and description. Unknown paths prerender to `404.html`.
import { layerHttp } from "@effect/ui/html/HtmlServerHttp"
import { Layer } from "effect"
import { document } from "virtual:@effect/ui/document"
import * as AgentConfirm from "../../src/agent/AgentConfirm.ts"
import * as AgentPage from "../../src/agent/AgentPage.ts"
import { allow } from "./agent.config.ts"
import { allPaths } from "./pages.ts"
import { Site, SiteRoute } from "./Site.ts"

// The home page renders every app with its sample data, while the build renders every other page at
// the same time. An app that misses the budget ships its loading state, so the budget is generous: a
// page that settles sooner is done sooner.
export default layerHttp(Site, { routes: SiteRoute, document, budget: "60 seconds" }).pipe(
	Layer.provide(AgentPage.layer({ allow })),
	Layer.provide(AgentConfirm.layer()),
)

export const prerender = [...allPaths, "/404"]
