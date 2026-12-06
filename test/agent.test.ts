import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { TestHost } from "effect/ui/testing"
import { Effect, Layer, Schema, type Scope } from "effect"
import { describe, expect, it } from "vitest"
import * as Agent from "../src/agent/Agent.ts"
import { makeTools, type TaskTool } from "../src/agent/AgentPage.ts"

// A small component with a contract, driven through the page's real tools on TestHost.

const PanelMessage = UiSchema.TaggedEnum({
	ClickedToggle: {},
	PickedSize: { size: Schema.Literals(["sm", "md", "lg"]) },
	ClickedClear: {},
	ClickedHidden: {},
})

const PanelAgent = Agent.contract({
	component: "Panel",
	message: PanelMessage,
	id: (props: { readonly name: string; readonly actionTitle: string }) => `panel:${props.name}`,
	label: (_model, props) => `${props.name} panel`,
	snapshot: {
		schema: Schema.Struct({ on: Schema.Boolean, size: Schema.String, items: Schema.Number }),
		from: (model: { readonly on: boolean; readonly size: string; readonly items: number }) => model,
	},
	choices: () => [
		{ value: "sm", label: "Small" },
		{ value: "md", label: "Medium" },
		{ value: "lg", label: "Large" },
	],
	actions: {
		ClickedToggle: { description: "Turn the panel on or off" },
		PickedSize: {
			description: "Choose the panel's size",
			check: (model, _props, message: { readonly size: string }) =>
				message.size === model.size ? `It's already ${model.size}.` : undefined,
		},
		ClickedClear: {
			description: "Remove every item",
			confirmationTitle: (_model, props) => props.actionTitle,
			consequential: true,
			target: (model) => ({ items: model.items, scope: { kind: "panel", order: ["first", "last"] } }),
		},
		ClickedHidden: { description: "Never available", enabled: () => false },
	},
})

const Panel = Html.component({
	name: "Panel",
	props: Schema.Struct({ name: Schema.String, actionTitle: Schema.String }),
	model: Schema.Struct({ on: Schema.Boolean, size: Schema.String, items: Schema.Number }),
	message: PanelMessage,
}).make({
	init: () => ({ on: false, size: "md", items: 3 }),
	update: {
		ClickedToggle: ($) => $.evolve({ on: (on) => !on }),
		PickedSize: ($, { size }) => $.evolve({ size }),
		ClickedClear: ($) => $.evolve({ items: 0 }),
		ClickedHidden: ($) => $.model,
	},
	subscriptions: ($) => [PanelAgent($)],
	view: (h, model) =>
		h.button
			.on("click", PanelMessage.ClickedToggle())
			.children(`${h.props.name}:${model.on ? "on" : "off"}:${model.size}:${model.items}`),
})

const PageMessage = UiSchema.TaggedEnum({ ClickedRemove: {}, RenamedAction: {} })
const Page = Html.component({
	name: "Page",
	model: Schema.Struct({ shown: Schema.Boolean, actionTitle: Schema.String }),
	message: PageMessage,
}).make({
	init: () => ({ shown: true, actionTitle: "Archive all items" }),
	update: {
		ClickedRemove: ($) => $.evolve({ shown: false }),
		RenamedAction: ($) => $.evolve({ actionTitle: "Delete all items" }),
	},
	view: (h, model) => h.div.children(model.shown && Panel(h, {
		key: "a",
		props: { name: "a", actionTitle: model.actionTitle },
	})),
})

const setup = (policy: "default" | "allow-all" = "default", tasks: ReadonlyArray<TaskTool> = []) =>
	Effect.gen(function* () {
		const registry = Agent.makeRegistry()
		const activity: Array<unknown> = []
		const tools = makeTools({
			registry,
			allow: { actions: ["Panel.ClickedToggle", "Panel.PickedSize", "Panel.ClickedClear"], tasks: tasks.map((task) => task.name) },
			tasks,
			policy: {
				decide: (step) => Effect.succeed(policy === "allow-all" ? "allow" : step.consequential ? "refuse" : "allow"),
			},
			onActivity: (a) => activity.push(a),
		})
		const tool = (name: string) => (input: any) =>
			Effect.promise(() =>
				tools.find((t) => t.name === name)!.execute(input, new AbortController().signal),
			) as Effect.Effect<any>
		const root = yield* TestHost.mount(Page, {}).pipe(Effect.provide(Layer.succeed(Agent.AgentRegistry, registry)))
		yield* TestHost.settle
		return { registry, root, tool, activity, tools }
	})

const run = <A, E>(effect: Effect.Effect<A, E, TestHost.TestHost | Scope.Scope>) =>
	Effect.runPromise(effect.pipe(Effect.scoped, Effect.provide(TestHost.layer())))

describe("the agent layer", () => {
	it("requires a fresh confirmation when the app changes the action title", () =>
		run(Effect.gen(function* () {
			const { registry, root } = yield* setup("allow-all")
			const entry = registry.get("panel:a")!
			const target = { items: 3, scope: { kind: "panel", order: ["first", "last"] } }
			const step = yield* entry.prepare("ClickedClear", {}, target)
			expect(step.description).toBe("Remove every item")
			expect(step.confirmationTitle).toBe("Archive all items")
			root.send(PageMessage.RenamedAction())
			yield* TestHost.settle
			const refusal = yield* Effect.flip(step.run())
			expect(refusal.reason).toBe("stale-target")
			expect(entry.snapshot()).toMatchObject({ items: 3 })
			const reviewed = yield* entry.prepare("ClickedClear", {}, target)
			expect(reviewed.confirmationTitle).toBe("Delete all items")
			expect((yield* reviewed.run()).after).toMatchObject({ items: 0 })
		})))

	it("requires an explicit, matching target for an opted-in task", () =>
		run(Effect.gen(function* () {
			const { tool } = yield* setup("allow-all", [{
				name: "clear_panel",
				title: "Clear panel",
				description: "Clear the currently observed panel",
				target: { id: "panel:a", action: "ClickedClear" },
				input: Schema.Struct({}),
				targetAcknowledgement: "explicit",
				consequential: true,
			}])
			const clear = tool("clear_panel")
			expect(yield* clear({ input: {} })).toHaveProperty("error")
			expect(yield* clear({ input: {}, target: { items: 1 } })).toHaveProperty("error")
			const target = { items: 3, scope: { order: ["first", "last"], kind: "panel" } }
			expect(yield* clear({ input: {}, target })).toEqual({ after: { on: false, size: "md", items: 0 } })
		})))

	it("discovers the input schema of an available action", () =>
		run(
			Effect.gen(function* () {
				const { tool } = yield* setup()
				const query = tool("page_query")
				const result = yield* query({ id: "panel:a", action: "PickedSize" })
				expect(result.action).toMatchObject({
					name: "PickedSize",
					input: { properties: { size: { enum: ["sm", "md", "lg"] } } },
					consequential: false,
				})
				expect(yield* query({ id: "panel:a", action: "ClickedHidden" })).toEqual({ error: "This action is unavailable." })
				expect(yield* query({ id: "panel:a", action: "PickedSize", cursor: 0 })).toHaveProperty("error")
			}),
		))

	it("does not enter tools whose signal is already aborted", () =>
		run(
			Effect.gen(function* () {
				const { tools, activity } = yield* setup()
				const signal = AbortSignal.abort()
				for (const tool of tools) {
					const result = yield* Effect.promise(() => tool.execute({}, signal))
					expect(result).toEqual({ error: "The tool was cancelled." })
				}
				expect(activity).toEqual([])
			}),
		))

	it("registers three page tools with honest annotations", () =>
		run(
			Effect.gen(function* () {
				const { tools } = yield* setup()
				expect(tools.map((t) => [t.name, t.annotations])).toEqual([
					["page_snapshot", { readOnlyHint: true, untrustedContentHint: true }],
					["page_query", { readOnlyHint: true, untrustedContentHint: true }],
					["page_act", { consequentialHint: true }],
				])
				for (const t of tools) expect(t.name.length).toBeLessThan(30)
				for (const t of tools) expect(t.description.length).toBeLessThan(500)
			}),
		))

	it("snapshots mounted components, their state, and only the allowed, enabled actions", () =>
		run(
			Effect.gen(function* () {
				const { tool } = yield* setup()
				const result = yield* tool("page_snapshot")({})
				expect(result).toEqual({
					components: [
						{
							id: "panel:a",
							component: "Panel",
							label: "a panel",
							state: { on: false, size: "md", items: 3 },
							actions: [
								{ name: "ClickedToggle" },
								{ name: "PickedSize" },
								{ name: "ClickedClear", consequential: true, target: { scope: { order: ["first", "last"], kind: "panel" }, items: 3 } },
							],
						},
					],
				})
			}),
		))

	it("queries a component's choices", () =>
		run(
			Effect.gen(function* () {
				const { tool } = yield* setup()
				expect(yield* tool("page_query")({ id: "panel:a" })).toEqual({
					id: "panel:a",
					choices: [
						{ value: "sm", label: "Small" },
						{ value: "md", label: "Medium" },
						{ value: "lg", label: "Large" },
					],
				})
			}),
		))

	it("acts through the component's own update: the Model and the view both change", () =>
		run(
			Effect.gen(function* () {
				const { tool, root, activity } = yield* setup()
				const result = yield* tool("page_act")({
					steps: [
						{ id: "panel:a", action: "ClickedToggle" },
						{ id: "panel:a", action: "PickedSize", input: { size: "lg" } },
					],
				})
				expect(result.results).toEqual([
					{
						id: "panel:a",
						action: "ClickedToggle",
						before: { on: false, size: "md", items: 3 },
						after: { on: true, size: "md", items: 3 },
					},
					{
						id: "panel:a",
						action: "PickedSize",
						before: { on: true, size: "md", items: 3 },
						after: { on: true, size: "lg", items: 3 },
					},
				])
				yield* TestHost.settle
				expect(root.text()).toBe("a:on:lg:3")
				expect(activity).toMatchObject([
					{ source: "agent", id: "panel:a", action: "ClickedToggle", outcome: "done" },
					{ source: "agent", id: "panel:a", action: "PickedSize", outcome: "done" },
				])
			}),
		))

	it("returns { error } for invalid input, disallowed or disabled actions, and unknown components", () =>
		run(
			Effect.gen(function* () {
				const { tool, root } = yield* setup()
				const invalid = yield* tool("page_act")({
					steps: [{ id: "panel:a", action: "PickedSize", input: { size: "huge" } }],
				})
				expect(invalid.results[0].error).toBeTypeOf("string")
				const hidden = yield* tool("page_act")({ steps: [{ id: "panel:a", action: "ClickedHidden" }] })
				expect(hidden.results[0].error).toContain("isn't allowed")
				const unknown = yield* tool("page_act")({ steps: [{ id: "panel:zzz", action: "ClickedToggle" }] })
				expect(unknown.results[0].error).toContain("panel:zzz")
				const malformed = yield* tool("page_act")({ steps: "nope" })
				expect(malformed.error).toBeTypeOf("string")
				yield* TestHost.settle
				expect(root.text()).toBe("a:off:md:3")
			}),
		))

	it("checks input against the current state before sending", () =>
		run(
			Effect.gen(function* () {
				const { tool } = yield* setup()
				const result = yield* tool("page_act")({
					steps: [{ id: "panel:a", action: "PickedSize", input: { size: "md" } }],
				})
				expect(result.results[0].error).toBe("It's already md.")
			}),
		))

	it("stops at the first failing step", () =>
		run(
			Effect.gen(function* () {
				const { tool, root } = yield* setup()
				const result = yield* tool("page_act")({
					steps: [
						{ id: "panel:a", action: "PickedSize", input: { size: "md" } },
						{ id: "panel:a", action: "ClickedToggle" },
					],
				})
				expect(result.results).toHaveLength(1)
				yield* TestHost.settle
				expect(root.text()).toBe("a:off:md:3")
			}),
		))

	it("refuses consequential actions under the default policy", () =>
		run(
			Effect.gen(function* () {
				const { tool, root } = yield* setup()
				const result = yield* tool("page_act")({
					steps: [{ id: "panel:a", action: "ClickedClear", target: { scope: { order: ["first", "last"], kind: "panel" }, items: 3 } }],
				})
				expect(result.results[0].error).toContain("needs a person to confirm")
				yield* TestHost.settle
				expect(root.text()).toBe("a:off:md:3")
			}),
		))

	it("runs a confirmed consequential action only against the target the agent named", () =>
		run(
			Effect.gen(function* () {
				const { tool, root } = yield* setup("allow-all")
				const stale = yield* tool("page_act")({
					steps: [{ id: "panel:a", action: "ClickedClear", target: { items: 3, scope: { kind: "panel", order: ["last", "first"] } } }],
				})
				expect(stale.results[0].error).toContain("changed since your snapshot")
				const done = yield* tool("page_act")({
					steps: [{ id: "panel:a", action: "ClickedClear", target: { scope: { order: ["first", "last"], kind: "panel" }, items: 3 } }],
				})
				expect(done.results[0].after).toEqual({ on: false, size: "md", items: 0 })
				yield* TestHost.settle
				expect(root.text()).toBe("a:off:md:0")
			}),
		))

	it("forgets a component when it unmounts", () =>
		run(
			Effect.gen(function* () {
				const { tool, root, registry } = yield* setup()
				root.send(PageMessage.ClickedRemove())
				yield* TestHost.settle
				expect(registry.list()).toEqual([])
				const result = yield* tool("page_act")({ steps: [{ id: "panel:a", action: "ClickedToggle" }] })
				expect(result.results[0].error).toContain("panel:a")
			}),
		))
})
