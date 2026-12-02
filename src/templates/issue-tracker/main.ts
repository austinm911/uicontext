import { Router } from "@effect/ui"
import { BrowserHost } from "@effect/ui/html"
import { Effect, Layer } from "effect"
import * as AgentApp from "../../agent/AgentApp.ts"
import { allow, tasks } from "./agent.ts"
import { IssueTrackerApp } from "./App.ts"
import { IssueTrackerRoute } from "./routes.ts"

// The browser entry: mount the app on the browser's Router, with the agent tools. Import this from
// your page's script (`<script type="module" src="/src/…/issue-tracker/main.ts">`) and give the
// element a height, such as `#app { height: 100dvh }`. Platform Layers only: the app provides its
// own services.
const root = document.getElementById("app")
if (root === null) throw new Error("The issue tracker mounts in an element with the id app.")

const Main = AgentApp.platform(BrowserHost.mount(IssueTrackerApp, Router.props(IssueTrackerRoute), root), {
	routes: IssueTrackerRoute,
	allow,
	tasks,
})

Layer.launch(Main).pipe(Effect.runFork)
