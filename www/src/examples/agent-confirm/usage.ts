import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { AgentConfirm } from "../../../../src/agent/AgentConfirm.ts"

// Mount the dialog once, anywhere in the app. The browser entry provides its policy below the agent
// tools, which `AgentApp.platform` does for you:
//
//   AgentApp.platform(BrowserHost.mount(App, props, root), { routes, allow, confirm: { timeout: "2 minutes" } })
//
// Then every consequential step an agent asks for waits here for a person's answer.
export const App = Html.component({ name: "App", model: Schema.Struct({}), message: Schema.Never }).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) => h.main.children(h.h1.children("Billing"), AgentConfirm(h, {})),
})
