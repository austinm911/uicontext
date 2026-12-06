import { Router } from "effect/ui"
import { BrowserHost } from "effect/ui/html"
import { Effect, Layer } from "effect"
import * as AgentApp from "../../agent/AgentApp.ts"
import { allow, tasks } from "./agent.ts"
import { DesignToolApp } from "./App.ts"
import { DesignRoute } from "./routes.ts"

// The browser entry: mount the design tool on the browser's Router, with the agent tools. Import
// this from your page's script and give the element a height, such as `#app { height: 100dvh }`.
// Platform Layers only: the app provides its own services.
// eslint-disable-next-line no-restricted-syntax -- the entry point finds the element it mounts in
const root = document.getElementById("app")
if (root === null) throw new Error("The design tool mounts in an element with the id app.")

const Main = AgentApp.platform(BrowserHost.mount(DesignToolApp, Router.props(DesignRoute), root), { routes: DesignRoute, allow, tasks })

Layer.launch(Main).pipe(Effect.runFork)
