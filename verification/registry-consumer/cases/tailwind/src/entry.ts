import { UiSchema } from "@effect/ui"
import { BrowserHost, Html } from "@effect/ui/html"
import { Effect, Layer, Schema } from "effect"
import { Badge } from "./ui/uicontext/components/Badge.ts"
import { Button, buttonStyle } from "./ui/uicontext/components/Button.ts"
import { sx } from "./ui/uicontext/components/Sx.ts"
import { Switch } from "./ui/uicontext/components/Switch.ts"
import * as themes from "./ui/uicontext/components/themes.stylex.ts"
import "./app.css"

const Theme = Schema.Literals(["default", "parchment", "ink"])
const Message = UiSchema.TaggedEnum({ Picked: { theme: Theme }, Toggled: { on: Schema.Boolean } })
const applied = {
	default: [],
	parchment: [...themes.parchment, themes.parchmentScheme],
	ink: [...themes.ink, themes.inkScheme],
} as const

/** StyleX's class and a Tailwind utility on one element: the utility wins, from its higher layer. */
const withClass = (attrs: ReturnType<typeof sx>, utilities: string) => ({ ...attrs, class: [attrs.class, utilities].filter(Boolean).join(" ") })

const App = Html.component({
	name: "TailwindConsumer",
	model: Schema.Struct({ theme: Theme, on: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ theme: "default", on: true }),
	update: {
		Picked: ($, { theme }) => $.evolve({ theme }),
		Toggled: ($, { on }) => $.evolve({ on }),
	},
	view: (h, { theme, on }) =>
		h.div.attrs({ ...withClass(sx(...applied[theme]), "flex flex-col gap-4 p-6 bg-surface-canvas text-fg"), "data-testid": "root" }).children(
			h.div.attr("class", "flex gap-2").children(
				Theme.literals.map((name) =>
					Button(h, { tone: "primary", emphasis: name === theme ? "solid" : "outline" })
						.key(name)
						.attr("aria-pressed", `${name === theme}`)
						.on("click", Message.Picked({ theme: name }))
						.children(name),
				),
			),
			h.div.attrs({ "data-testid": "card", class: "bg-surface text-muted rounded-control shadow-menu h-control duration-base" }).children("A Tailwind card"),
			h.div.attrs({ ...withClass(sx(...themes.sunburst, themes.sunburstScheme),"bg-surface p-2"), "data-testid": "nested" }).children("Nested theme"),
			h.div.attr("class", "flex items-center gap-3").children(
				h.button.attrs({ type: "button", "data-testid": "plain", ...sx(...buttonStyle({ tone: "primary" })) }).children("Save"),
				h.button.attrs({ type: "button", "data-testid": "padded", ...withClass(sx(...buttonStyle({ tone: "primary" })), "px-10") }).children("Save"),
				Badge(h, { tone: "success" }).attr("data-testid", "badge").children("Done"),
				Switch(h, { checked: on, label: "Notify", onToggle: (on) => Message.Toggled({ on }) }),
			),
		),
})

Effect.runFork(Layer.launch(BrowserHost.mount(App, {}, document.querySelector("main")!)))
