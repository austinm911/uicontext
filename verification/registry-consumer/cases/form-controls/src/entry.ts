import { BrowserHost, Html } from "@effect/ui/html"
import { Effect, Layer, Schema } from "effect"
import { FormField, Input } from "./ui/uicontext/components/FormControls.ts"
import "./base.css"

const App = Html.component({ name: "RegistryForm", model: Schema.Null, message: Schema.Never }).make({
	init: () => null,
	update: {},
	view: (h) => FormField(h, { id: "name", label: "Workflow name" }, (attrs) => Input(h).attrs(attrs)),
})

Effect.runFork(Layer.launch(BrowserHost.mount(App, {}, document.querySelector("main")!)))
