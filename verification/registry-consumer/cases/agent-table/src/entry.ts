import "@w3c/webmcp-polyfill/auto"
import { BrowserHost, Html } from "@effect/ui/html"
import { Effect, Layer, Schema } from "effect"
import { AgentConfirm, layer as confirmLayer } from "./ui/uicontext/components/agent/AgentConfirm.ts"
import { layer as pageLayer } from "./ui/uicontext/components/agent/AgentPage.ts"
import { Table } from "./ui/uicontext/components/kit/Table.ts"
import "./base.css"

const App = Html.component({ name: "RegistryAgentTable", model: Schema.Null, message: Schema.Never }).make({
	init: () => null,
	update: {},
	view: (h) => h.div.children(
		Table(h, {
			props: {
				agentId: "consumer-table",
				label: "Workflows",
				properties: [],
				items: [{ id: "row", title: "Daily digest", values: {} }],
			},
		}),
		AgentConfirm(h, {}),
	),
})

const main = BrowserHost.mount(App, {}, document.querySelector("main")!).pipe(
	Layer.provide(pageLayer({ allow: { actions: ["Table.RequestedSelection"] } })),
	Layer.provide(confirmLayer()),
)
Effect.runFork(Layer.launch(main))
