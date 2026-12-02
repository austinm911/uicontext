import { UiSchema } from "@effect/ui"
import { Html, HtmlHydrate, HtmlServer } from "@effect/ui/html"
import { Effect, Fiber, Layer, Schema } from "effect"
import { expect, it } from "vitest"
import * as Agent from "../../src/agent/Agent.ts"
import { until } from "./harness.ts"

// Two components that declare one agent id, server-rendered and then hydrated with a live registry:
// both must adopt their nodes and stay interactive, and agents reach the second as "votes#2".

const CounterMessage = UiSchema.TaggedEnum({ ClickedVote: {} })

const CounterAgent = Agent.contract({
	component: "Counter",
	message: CounterMessage,
	id: () => "votes",
	label: () => "Votes",
	snapshot: { schema: Schema.Struct({ votes: Schema.Number }), from: (model: { readonly votes: number }) => model },
	actions: { ClickedVote: { description: "Add a vote" } },
})

const Counter = Html.component({
	name: "Counter",
	model: Schema.Struct({ votes: Schema.Number }),
	message: CounterMessage,
}).make({
	init: () => ({ votes: 0 }),
	update: { ClickedVote: ($) => $.evolve({ votes: (n) => n + 1 }) },
	subscriptions: ($) => [CounterAgent($)],
	view: (h, model) => h.button.on("click", CounterMessage.ClickedVote()).children(`Votes ${model.votes}`),
})

const Page = Html.component({ name: "Page", model: Schema.Struct({}), message: Schema.Never }).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) => h.div.children(Counter(h, { key: "a" }), Counter(h, { key: "b" })),
})

it("hydrates two components with one agent id, and both keep working", async () => {
	const rendered = await Effect.runPromise(HtmlServer.renderToHtml(Page, {}))
	const root = document.createElement("div")
	root.innerHTML = rendered.html
	document.body.append(root)
	const warnings: Array<string> = []
	const registry = Agent.makeRegistry({ warn: (m) => warnings.push(m), settle: (check) => setTimeout(check, 0) })
	const fiber = HtmlHydrate.hydrateEffect(Page, {}, root, rendered.state).pipe(
		Effect.andThen(Effect.never),
		Effect.scoped,
		Effect.provide(Layer.succeed(Agent.AgentRegistry, registry)),
		Effect.runFork,
	)
	try {
		await until(() => registry.list().length === 2, "both counters registered")
		expect(registry.list().map((e) => e.id)).toEqual(["votes", "votes#2"])
		await until(() => warnings.length === 1, "the clash is reported once")
		const buttons = root.querySelectorAll("button")
		expect(buttons).toHaveLength(2)
		buttons[1]!.click()
		await until(() => root.textContent === "Votes 0Votes 1", "the second counter counts a click")
		await Effect.runPromise(registry.get("votes#2")!.act("ClickedVote", {}, undefined))
		await until(() => root.textContent === "Votes 0Votes 2", "an agent reaches the second counter")
	} finally {
		await Effect.runPromise(Fiber.interrupt(fiber))
		root.remove()
	}
})
