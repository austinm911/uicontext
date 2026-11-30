import { BrowserHost } from "@effect/ui/html"
import { Effect, Layer } from "effect"
import * as AgentConfirm from "../../src/agent/AgentConfirm.ts"
import * as AgentPage from "../../src/agent/AgentPage.ts"
import { allow } from "./agent.config.ts"
import { Gallery } from "./Gallery.ts"
import "./base.css"

if (import.meta.env.DEV) await import("@w3c/webmcp-polyfill/auto")

const root = document.getElementById("app")
if (!root) throw new Error("The gallery needs an app root.")

const Main = BrowserHost.mount(Gallery, { initialHash: location.hash.slice(1) }, root).pipe(
	Layer.provide(AgentPage.layer({ allow })),
	Layer.provide(AgentConfirm.layer()),
)

Layer.launch(Main).pipe(Effect.runFork)
