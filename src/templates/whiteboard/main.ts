import { Router } from "effect/ui"
import { BrowserHost } from "effect/ui/html"
import { Effect, Layer } from "effect"
import * as AgentApp from "../../agent/AgentApp.ts"
import { allow, tasks } from "./agent.ts"
import { WhiteboardApp } from "./App.ts"
import { BoardRoute } from "./routes.ts"

// The browser entry: mount the whiteboard on the browser's Router, with the agent tools. Give the
// element a height, such as `#app { height: 100dvh }`. Platform Layers only.
// eslint-disable-next-line no-restricted-syntax -- the entry point finds the element it mounts in
const root = document.getElementById("app")
if (root === null) throw new Error("The whiteboard mounts in an element with the id app.")

const Main = AgentApp.platform(BrowserHost.mount(WhiteboardApp, Router.props(BoardRoute), root), { routes: BoardRoute, allow, tasks })

Layer.launch(Main).pipe(Effect.runFork)
