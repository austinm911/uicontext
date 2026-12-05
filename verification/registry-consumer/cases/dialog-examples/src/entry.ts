import { BrowserHost } from "effect/ui/html"
import { Effect, Layer } from "effect"
// the Dialog page's examples, copied as the docs show them, after installing only dialog
import { ArchiveDialog } from "./demo.ts"
import "./base.css"

Effect.runFork(Layer.launch(BrowserHost.mount(ArchiveDialog, {}, document.querySelector("main")!)))
