import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { TestHost } from "@effect/ui/testing"
import { Effect, Layer, Schema, type Scope } from "effect"
import { describe, expect, it } from "vitest"
import * as Agent from "../src/agent/Agent.ts"
import { makeTools, type Step } from "../src/agent/AgentPage.ts"

// The registry's second round: read-only entries in page_snapshot, consequential depending on the
// input with a per-input target, and the policy seeing a checked step that is checked again after.

const Row = Schema.Struct({ id: Schema.String, title: Schema.String })
const RowsMessage = UiSchema.TaggedEnum({
	ClickedRowAction: { id: Schema.String, action: Schema.Literals(["rename", "delete"]) },
	RenamedRow: { id: Schema.String, title: Schema.String },
})

type RowsModel = { readonly rows: ReadonlyArray<typeof Row.Type>; readonly log: ReadonlyArray<string> }

const RowsAgent = Agent.contract({
	component: "Rows",
	message: RowsMessage,
	id: () => "rows",
	label: () => "Rows",
	snapshot: { schema: Schema.Struct({ rows: Schema.Array(Row) }), from: (model: RowsModel) => ({ rows: model.rows }) },
	actions: {
		ClickedRowAction: {
			description: "Rename or delete one row by id",
			check: (model, _props, m: { readonly id: string }) =>
				model.rows.some((r) => r.id === m.id) ? undefined : `No row ${m.id}.`,
			consequential: (_model, _props, m: { readonly action: string }) => m.action === "delete",
			targetOf: (model, _props, m: { readonly id: string }) => model.rows.find((r) => r.id === m.id) ?? null,
		},
	},
})

const Rows = Html.component({
	name: "Rows",
	model: Schema.Struct({ rows: Schema.Array(Row), log: Schema.Array(Schema.String) }),
	message: RowsMessage,
}).make({
	init: () => ({
		rows: [
			{ id: "a", title: "Alpha" },
			{ id: "b", title: "Beta" },
		],
		log: [],
	}),
	update: {
		ClickedRowAction: ($, { id, action }) =>
			$.evolve({
				rows: (rows) => (action === "delete" ? rows.filter((r) => r.id !== id) : rows),
				log: (log) => [...log, `${action}:${id}`],
			}),
		RenamedRow: ($, { id, title }) =>
			$.evolve({ rows: (rows) => rows.map((r) => (r.id === id ? { ...r, title } : r)) }),
	},
	subscriptions: ($) => [RowsAgent($), BannerAgent($)],
	view: (h, model) => h.ul.children(...model.rows.map((r) => h.li.key(r.id).children(r.title))),
})

// a read-only contract: state for agents to read, nothing to do
const BannerAgent = Agent.contract({
	component: "Banner",
	message: RowsMessage,
	id: () => "banner",
	label: () => "Notice",
	snapshot: {
		schema: Schema.Struct({ rows: Schema.Number }),
		from: (model: RowsModel) => ({ rows: model.rows.length }),
	},
	actions: {},
})

const setup = (
	allow: ReadonlyArray<string>,
	decide: (step: Step) => Effect.Effect<"allow" | "refuse"> = () => Effect.succeed("allow"),
) =>
	Effect.gen(function* () {
		const registry = Agent.makeRegistry()
		const steps: Array<Step> = []
		const tools = makeTools({
			registry,
			allow: { actions: allow },
			policy: {
				decide: (step) =>
					Effect.flatMap(
						Effect.sync(() => steps.push(step)),
						() => decide(step),
					),
			},
		})
		const tool = (name: string) => (input: any) =>
			Effect.promise(() =>
				tools.find((t) => t.name === name)!.execute(input, new AbortController().signal),
			) as Effect.Effect<any>
		const root = yield* TestHost.mount(Rows, {}).pipe(Effect.provide(Layer.succeed(Agent.AgentRegistry, registry)))
		yield* TestHost.settle
		return { root, tool, steps }
	})

const run = <A, E>(effect: Effect.Effect<A, E, TestHost.TestHost | Scope.Scope>) =>
	Effect.runPromise(effect.pipe(Effect.scoped, Effect.provide(TestHost.layer())))

describe("read-only entries", () => {
	it("lists a component the allow list names bare, with no actions, and hides ones it doesn't name", () =>
		run(
			Effect.gen(function* () {
				const { tool } = yield* setup(["Banner"])
				const { components } = yield* tool("page_snapshot")({})
				expect(components).toEqual([
					{ id: "banner", component: "Banner", label: "Notice", state: { rows: 2 }, actions: [] },
				])
				const query = yield* tool("page_query")({ id: "rows" })
				expect(query.error).toContain("rows")
			}),
		))
})

describe("consequential by input", () => {
	it("shows the action as sometimes consequential, with a per-input target", () =>
		run(
			Effect.gen(function* () {
				const { tool } = yield* setup(["Rows.*"])
				const { components } = yield* tool("page_snapshot")({})
				expect(components[0].actions).toEqual([
					{ name: "ClickedRowAction", consequential: "sometimes", target: "per input" },
				])
			}),
		))

	it("runs the plain input with no target and no question", () =>
		run(
			Effect.gen(function* () {
				const { tool, steps } = yield* setup(["Rows.*"])
				const result = yield* tool("page_act")({
					steps: [{ id: "rows", action: "ClickedRowAction", input: { id: "a", action: "rename" } }],
				})
				expect(result.results[0].error).toBeUndefined()
				expect(steps[0]).toMatchObject({
					consequential: false,
					label: "Rows",
					description: "Rename or delete one row by id",
				})
			}),
		))

	it("asks for the named row's state on the consequential input, and tells the agent what it is now", () =>
		run(
			Effect.gen(function* () {
				const { tool, steps, root } = yield* setup(["Rows.*"])
				const missing = yield* tool("page_act")({
					steps: [{ id: "rows", action: "ClickedRowAction", input: { id: "b", action: "delete" } }],
				})
				expect(missing.results[0].error).toContain('{"id":"b","title":"Beta"}')
				expect(steps).toEqual([])
				const done = yield* tool("page_act")({
					steps: [
						{
							id: "rows",
							action: "ClickedRowAction",
							input: { id: "b", action: "delete" },
							target: { id: "b", title: "Beta" },
						},
					],
				})
				expect(done.results[0].after).toEqual({ rows: [{ id: "a", title: "Alpha" }] })
				expect(steps[0]).toMatchObject({
					id: "rows",
					component: "Rows",
					action: "ClickedRowAction",
					consequential: true,
					target: { id: "b", title: "Beta" },
				})
				yield* TestHost.settle
				expect(root.text()).toBe("Alpha")
			}),
		))

	it("checks the target again after the policy answers, in case the row changed meanwhile", () =>
		run(
			Effect.gen(function* () {
				let renamed = () => {}
				const { tool, root } = yield* setup(["Rows.*"], () =>
					Effect.sync(() => {
						renamed()
						return "allow" as const
					}),
				)
				renamed = () => root.send(RowsMessage.RenamedRow({ id: "a", title: "Renamed" }))
				const result = yield* tool("page_act")({
					steps: [
						{
							id: "rows",
							action: "ClickedRowAction",
							input: { id: "a", action: "delete" },
							target: { id: "a", title: "Alpha" },
						},
					],
				})
				expect(result.results[0].error).toContain("Renamed")
				yield* TestHost.settle
				expect(root.text()).toBe("RenamedBeta")
			}),
		))
})

// Two mounted components with one agent id: an app bug, but never a blank page.
const PairMessage = UiSchema.TaggedEnum({ ClickedHideFirst: {} })
const Pair = Html.component({
	name: "Pair",
	model: Schema.Struct({ first: Schema.Boolean }),
	message: PairMessage,
}).make({
	init: () => ({ first: true }),
	update: { ClickedHideFirst: ($) => $.evolve({ first: false }) },
	view: (h, model) => h.div.children(model.first && Rows(h, { key: "one" }), Rows(h, { key: "two" })),
})

const entryOf = (id: string) =>
	({
		id,
		component: "Rows",
		label: () => id,
		snapshot: () => null,
		choices: () => undefined,
		actions: () => [],
		target: () => undefined,
	}) as unknown as Agent.AgentEntry

describe("duplicate agent ids", () => {
	it("gives the later component the first free suffix and warns once per id", () => {
		const warnings: Array<string> = []
		const registry = Agent.makeRegistry({ warn: (m) => warnings.push(m), settle: (check) => check() })
		const off1 = registry.register(entryOf("rows"))
		const off2 = registry.register(entryOf("rows"))
		const off3 = registry.register(entryOf("rows"))
		expect(registry.list().map((e) => e.id)).toEqual(["rows", "rows#2", "rows#3"])
		expect(warnings).toHaveLength(1)
		expect(warnings[0]).toContain('"rows"')
		expect(warnings[0]).toContain('"rows#2"')
		// the holder leaves: the next in line takes the plain id back, and its old id still reaches it
		off1()
		expect(registry.list().map((e) => e.id).sort()).toEqual(["rows", "rows#3"])
		expect(registry.get("rows#2")?.id).toBe("rows")
		// a new clash skips the alias, so "rows#2" never names two components
		const off4 = registry.register(entryOf("rows"))
		expect(registry.list().map((e) => e.id).sort()).toEqual(["rows", "rows#3", "rows#4"])
		off2()
		off3()
		off4()
		expect(registry.list()).toEqual([])
		expect(registry.get("rows#2")).toBeUndefined()
	})

	it("says nothing about a component that moves: it mounts again before its old self leaves", () => {
		const warnings: Array<string> = []
		const checks: Array<() => void> = []
		const registry = Agent.makeRegistry({ warn: (m) => warnings.push(m), settle: (check) => checks.push(check) })
		const old = registry.register(entryOf("composer"))
		registry.register(entryOf("composer"))
		old()
		for (const check of checks) check()
		expect(warnings).toEqual([])
		expect(registry.list().map((e) => e.id)).toEqual(["composer"])
	})

	it("keeps both components rendered and reachable to agents", () =>
		run(
			Effect.gen(function* () {
				const warnings: Array<string> = []
				const registry = Agent.makeRegistry({ warn: (m) => warnings.push(m), settle: (check) => check() })
				const tools = makeTools({
					registry,
					allow: { actions: ["Rows.*"] },
					policy: { decide: () => Effect.succeed("allow") },
				})
				const tool = (name: string) => (input: any) =>
					Effect.promise(() =>
						tools.find((t) => t.name === name)!.execute(input, new AbortController().signal),
					) as Effect.Effect<any>
				const root = yield* TestHost.mount(Pair, {}).pipe(Effect.provide(Layer.succeed(Agent.AgentRegistry, registry)))
				yield* TestHost.settle
				expect(root.text()).toBe("AlphaBetaAlphaBeta")
				const { components } = yield* tool("page_snapshot")({})
				expect(components.map((c: any) => c.id)).toEqual(["rows", "rows#2"])
				expect(warnings).toHaveLength(2) // "rows" and "banner"
				const result = yield* tool("page_act")({
					steps: [
						{
							id: "rows#2",
							action: "ClickedRowAction",
							input: { id: "a", action: "delete" },
							target: { id: "a", title: "Alpha" },
						},
					],
				})
				expect(result.results[0].error).toBeUndefined()
				yield* TestHost.settle
				expect(root.text()).toBe("AlphaBetaBeta")
				root.send(PairMessage.ClickedHideFirst())
				yield* TestHost.settle
				expect(root.text()).toBe("Beta")
				// the second takes the plain id back; agents holding "rows#2" still reach it
				const after = yield* tool("page_snapshot")({})
				expect(after.components.map((c: any) => c.id)).toEqual(["rows"])
				const again = yield* tool("page_act")({
					steps: [{ id: "rows#2", action: "ClickedRowAction", input: { id: "b", action: "rename" } }],
				})
				expect(again.results[0].error).toBeUndefined()
			}),
		))
})
