import { Router } from "@effect/ui"
import { BrowserHost } from "@effect/ui/html"
import { Effect, Layer } from "effect"
import * as AgentApp from "../../agent/AgentApp.ts"
import { allow, tasks } from "./agent.ts"
import { TeamAssistantApp } from "./App.ts"
import { TeamAssistantRoute } from "./routes.ts"

// The browser entry: mount the app on the browser's Router, with the agent tools. Import this from
// your page's script and give the element a height, such as `#app { height: 100dvh }`. Platform
// Layers only: the app provides its own services.
const root = document.getElementById("app")
if (root === null) throw new Error("The team assistant mounts in an element with the id app.")

const Main = AgentApp.platform(BrowserHost.mount(TeamAssistantApp, Router.props(TeamAssistantRoute), root), {
	routes: TeamAssistantRoute,
	allow,
	tasks,
})

Layer.launch(Main).pipe(Effect.runFork)
