import { UiSchema } from "@effect/ui"
import { BrowserHost, Html } from "@effect/ui/html"
import { Effect, Layer, Schema } from "effect"
import { Tabs } from "./ui/uicontext/components/kit/Tabs.ts"
import "./base.css"

const params = new URLSearchParams(location.search)
const Value = Schema.Literals(["first", "second"])
const Message = UiSchema.TaggedEnum({ Selected: { value: Value } })
const items = [
	{ value: "first", label: "All records", glyph: "▦", keepMounted: true },
	{ value: "second", label: "Filtered records", glyph: "▤" },
] as const

document.documentElement.style.colorScheme = params.get("theme") === "dark" ? "dark" : "light"
const App = Html.component({
	name: "RegistryTabs",
	model: Schema.Struct({ value: Value }),
	message: Message,
}).make({
	init: () => ({ value: "first" }),
	update: { Selected: ($, { value }) => $.evolve({ value }) },
	view: (h, { value }) => Tabs(h, {
		label: "Views",
		value,
		items,
		onSelect: (value) => Message.Selected({ value }),
		panelMode: params.get("panel") === "shared" ? "shared" : undefined,
		actions: h.button.attr("type", "button").children("Add view"),
		panel: (value) => h.div.children(
			h.p.children(value === "first" ? "Two records" : "One record"),
			h.input.attr("aria-label", "Draft"),
		),
	}),
})

Effect.runFork(Layer.launch(BrowserHost.mount(App, {}, document.querySelector("main")!)))
