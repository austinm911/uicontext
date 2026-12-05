import { BrowserHost } from "effect/ui/html"
import { Effect, Layer } from "effect"
// the List page's examples, copied as the docs show them, after installing only list
import { IssueList } from "./demo.ts"
import "./base.css"

Effect.runFork(Layer.launch(BrowserHost.mount(IssueList, {}, document.querySelector("main")!)))
