import { Command, type Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Locator, TestHost } from "@effect/ui/testing"
import { Context, Effect, Layer, Schema } from "effect"
import { describe, expect, expectTypeOf, it } from "vitest"
import { AppShell } from "../src/kit/AppShell.ts"
import { run, ssr } from "./kit-harness.ts"

// The slots take what a div's children take: a union of routed pages, as a router's `match` returns,
// and pages that need services, which the app provides once around the shell.

class Clock extends Context.Service<Clock, { readonly now: string }>()("test/Clock") {}

const PageMessage = UiSchema.TaggedEnum({ ClickedRefresh: {}, Refreshed: { at: Schema.String } })

/** a page's Command that reaches a service, as pages that read live views do */
class ReadClock extends Command.Service<ReadClock>()("test/ReadClock", { success: PageMessage }) {
	static readonly layer = this.toLayer(
		Effect.gen(function* () {
			const clock = yield* Clock
			return () => Effect.succeed(PageMessage.Refreshed({ at: clock.now }))
		}),
	)
}

const LivePage = Html.component({
	name: "LivePage",
	props: Schema.Struct({ id: Schema.String }),
	model: Schema.Struct({ at: Schema.String }),
	message: PageMessage,
}).make({
	init: () => ({ at: "never" }),
	update: {
		ClickedRefresh: ($) => $.run(ReadClock.make()),
		Refreshed: ($, { at }) => $.evolve({ at }),
	},
	view: (h, model) => h.button.on("click", PageMessage.ClickedRefresh()).children(`live ${h.props.id} ${model.at}`),
})

const PlainPage = Html.component({ name: "PlainPage", model: Schema.Struct({}), message: Schema.Never }).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) => h.p.children("plain"),
})

type Route = "live" | "plain" | "missing"

/** a router's `match`: each case a different kind of child */
const match = <A, B, C>(route: Route, cases: { live: () => A; plain: () => B; missing: () => C }): A | B | C =>
	route === "live" ? cases.live() : route === "plain" ? cases.plain() : cases.missing()

const AppMessage = UiSchema.TaggedEnum({ ClosedPanel: {} })

const App = Html.component({
	name: "App",
	props: Schema.Struct({ route: Schema.Literals(["live", "plain", "missing"]) }),
	model: Schema.Struct({ panel: Schema.Boolean }),
	message: AppMessage,
}).make({
	init: () => ({ panel: true }),
	update: { ClosedPanel: ($) => $.evolve({ panel: false }) },
	view: (h, model) =>
		AppShell(h, {
			props: { label: "Workspace", panelOpen: model.panel },
			onEmit: (event) => (event._tag === "RequestedClosePanel" ? AppMessage.ClosedPanel() : undefined),
			slots: {
				sidebar: h.p.children("nav"),
				main: match(h.props.route, {
					live: () => LivePage(h, { key: "live", props: { id: "main" } }),
					plain: () => PlainPage(h, { key: "plain" }),
					missing: () => h.p.children("Not found"),
				}),
				panel: [h.h3.children("Details"), LivePage(h, { key: "panel", props: { id: "panel" } })],
			},
		}),
})

const services = ReadClock.layer.pipe(Layer.provide(Layer.succeed(Clock, { now: "noon" })))

describe("AppShell slots", () => {
	it("pass the slotted pages' requirements up to the app, as a div's children do", () => {
		expectTypeOf<Component.Requirements<typeof App>>().toEqualTypeOf<ReadClock>()
	})

	it("render a union of routed pages, plain markup, and pages that need services", async () => {
		expect(await ssr(App, { route: "live" })).toContain("live main never")
		expect(await ssr(App, { route: "plain" })).toContain("plain")
		const missing = await ssr(App, { route: "missing" })
		expect(missing).toContain("Not found")
		expect(missing).toContain("live panel never")
	})

	it("run the slotted pages' Commands with the services the app provides", () =>
		run(
			Effect.gen(function* () {
				const root = yield* TestHost.mount(App, { route: "live" }).pipe(Effect.provide(services))
				yield* TestHost.settle
				Locator.fire(root.get(Locator.text("live main never")), "click", {})
				yield* TestHost.settle
				expect(root.text()).toContain("live main noon")
				Locator.fire(root.get(Locator.attr("aria-label", "Close panel")), "click", {})
				yield* TestHost.settle
				expect(root.text()).not.toContain("live panel")
			}),
		))
})
