import { UiSchema } from "@effect/ui"
import { BrowserHost, Html } from "@effect/ui/html"
import { Effect, Layer, Schema } from "effect"
import { ConversationViewport } from "./ui/uicontext/components/kit/ConversationViewport.ts"
import "./base.css"

const Message = UiSchema.TaggedEnum({ Appended: {} })
const App = Html.component({
	name: "InstalledConversationViewport",
	model: Schema.Struct({ count: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ count: 12 }),
	update: { Appended: ($) => $.evolve({ count: (count) => count + 1 }) },
	view: (h, { count }) =>
		h.div.attr("class", "workspace").children(
			ConversationViewport(h, {
				key: "transcript",
				props: { label: "Conversation history" },
				slots: {
					content: h.div.attrs({ role: "log", "aria-live": "polite" }).children(
						h.ol.attr("aria-label", "Messages").children(
							Array.from({ length: count }, (_, i) =>
								h.li.key(String(i)).children(h.p.children(`Reply ${i + 1}`))),
						),
					),
				},
			}),
			h.button.attr("type", "button").on("click", Message.Appended()).children("Add reply"),
		),
})

document.documentElement.style.colorScheme = new URLSearchParams(location.search).get("theme") === "dark" ? "dark" : "light"
Effect.runFork(Layer.launch(BrowserHost.mount(App, {}, document.querySelector("main")!)))
