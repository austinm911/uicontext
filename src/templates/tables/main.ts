import { Router } from "@effect/ui"
import { BrowserHost } from "@effect/ui/html"
import { Effect, Layer } from "effect"
import * as AgentApp from "../../agent/AgentApp.ts"
import { allow, tasks } from "./agent.ts"
import { TablesApp } from "./App.ts"
import { TablesRoute } from "./routes.ts"

// The browser entry: mount the database on the browser's Router, with the agent tools. Import this
// from your page's script and give the element a height, such as `#app { height: 100dvh }`. Platform
// Layers only: the app provides its own services.
const root = document.getElementById("app")
if (root === null) throw new Error("The database mounts in an element with the id app.")

const Main = AgentApp.platform(BrowserHost.mount(TablesApp, Router.props(TablesRoute), root), { routes: TablesRoute, allow, tasks })

Layer.launch(Main).pipe(Effect.runFork)
