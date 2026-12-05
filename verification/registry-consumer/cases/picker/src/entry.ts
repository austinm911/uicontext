import { UiSchema } from "effect/ui"
import { BrowserHost, Html } from "effect/ui/html"
import { Effect, Layer, Schema } from "effect"
import { Picker, type PickerOption } from "./ui/uicontext/components/Picker.ts"
import "./base.css"

const options: ReadonlyArray<PickerOption> = [
	{ value: "todo", label: "Todo", glyph: { _tag: "Text", text: "○" } },
	{ value: "done", label: "Done", glyph: { _tag: "Text", text: "✓" } },
]
const Message = UiSchema.TaggedEnum({ Selected: { value: Schema.String } })
const App = Html.component({
	name: "RegistryPicker",
	model: Schema.Struct({ value: Schema.String }),
	message: Message,
}).make({
	init: () => ({ value: "todo" }),
	update: { Selected: ($, { value }) => $.evolve({ value }) },
	view: (h, model) => Picker(h, {
		props: { agent: false, name: "Status", options, selected: model.value, empty: options[0]! },
		onEmit: { RequestedChange: ({ value }) => Message.Selected({ value }) },
	}),
})

Effect.runFork(Layer.launch(BrowserHost.mount(App, {}, document.querySelector("main")!)))
