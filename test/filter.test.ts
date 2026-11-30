import { UiSchema } from "@effect/ui"
import { Html, HtmlServer } from "@effect/ui/html"
import { Story, TestHost } from "@effect/ui/testing"
import { Effect, Layer, Schema, type Scope } from "effect"
import { describe, expect, it } from "vitest"
import * as Agent from "../src/agent/Agent.ts"
import { makeTools } from "../src/agent/AgentPage.ts"
import {
	describeCondition,
	Filter,
	FilterBar,
	FilterBarEvents,
	FilterBarMessage,
	type FilterBarProps,
	filterItems,
	matches,
	type SavedView,
} from "../src/kit/Filter.ts"
import type { Item, Property } from "../src/kit/Property.ts"

// K-FILTER: the matcher on plain data, the bar's events, and its agent contract.

const properties: ReadonlyArray<Property> = [
	{
		key: "status",
		label: "Status",
		kind: "select",
		options: [
			{ value: "todo", label: "Todo" },
			{ value: "done", label: "Done" },
		],
	},
	{
		key: "labels",
		label: "Labels",
		kind: "multiSelect",
		options: [
			{ value: "bug", label: "Bug" },
			{ value: "docs", label: "Docs" },
		],
	},
	{ key: "estimate", label: "Estimate", kind: "number" },
	{ key: "due", label: "Due", kind: "date" },
	{ key: "flagged", label: "Flagged", kind: "checkbox" },
]

const item = (n: number, values: Item["values"]): Item => ({ id: `i${n}`, title: `Task ${n}`, values })

const items = [
	item(1, { status: "todo", labels: ["bug"], estimate: 1, due: "2026-12-01", flagged: true }),
	item(2, { status: "done", labels: ["docs"], estimate: 5, due: "2026-12-10", flagged: false }),
	item(3, { status: "todo", labels: [], estimate: null, due: null, flagged: false }),
]

const ids = (filter: Filter) => filterItems(items, filter, properties).map((i) => i.id)

describe("matches", () => {
	it("filters by choices, lists, numbers, dates, checkboxes and the title", () => {
		expect(ids({ match: "all", conditions: [{ key: "status", op: "is", value: ["todo"] }] })).toEqual(["i1", "i3"])
		expect(ids({ match: "all", conditions: [{ key: "status", op: "isNot", value: ["todo"] }] })).toEqual(["i2"])
		expect(ids({ match: "all", conditions: [{ key: "labels", op: "hasNone", value: ["bug"] }] })).toEqual(["i2", "i3"])
		expect(ids({ match: "all", conditions: [{ key: "estimate", op: "gte", value: 2 }] })).toEqual(["i2"])
		expect(ids({ match: "all", conditions: [{ key: "estimate", op: "isEmpty", value: null }] })).toEqual(["i3"])
		expect(ids({ match: "all", conditions: [{ key: "due", op: "before", value: "2026-12-05" }] })).toEqual(["i1"])
		expect(ids({ match: "all", conditions: [{ key: "flagged", op: "is", value: true }] })).toEqual(["i1"])
		expect(ids({ match: "all", conditions: [{ key: "title", op: "contains", value: "task 2" }] })).toEqual(["i2"])
	})

	it("combines with all or any, and ignores conditions still waiting for a value", () => {
		const both = [
			{ key: "status", op: "is" as const, value: ["done"] },
			{ key: "flagged", op: "is" as const, value: true },
		]
		expect(ids({ match: "all", conditions: both })).toEqual([])
		expect(ids({ match: "any", conditions: both })).toEqual(["i1", "i2"])
		expect(ids({ match: "all", conditions: [{ key: "status", op: "is", value: [] }] })).toEqual(["i1", "i2", "i3"])
		expect(
			matches(items[0]!, { match: "all", conditions: [{ key: "nope", op: "is", value: ["x"] }] }, properties),
		).toBe(true)
	})

	it("describes a condition in words", () => {
		expect(describeCondition(properties[0]!, { key: "status", op: "is", value: ["todo", "done"] })).toBe(
			"Status is any of Todo, Done",
		)
		expect(describeCondition(properties[2]!, { key: "estimate", op: "isEmpty", value: null })).toBe("Estimate is empty")
	})
})

const views: ReadonlyArray<SavedView> = [
	{ id: "all", label: "All", filter: { conditions: [], match: "all" }, shared: true },
	{ id: "mine", label: "Mine", filter: { conditions: [{ key: "status", op: "is", value: ["todo"] }], match: "all" } },
]

const props = (extra: Partial<FilterBarProps> = {}): FilterBarProps => ({
	label: "Tasks",
	properties,
	filter: views[1]!.filter,
	views,
	view: "mine",
	...extra,
})

describe("FilterBar logic", () => {
	it("adds a condition with the property's default and opens it", () => {
		const s = Story.start(FilterBar, props())
		s.send(FilterBarMessage.AddedCondition({ key: "estimate" }))
		s.emitted(
			FilterBarEvents.ChangedFilter({
				filter: {
					match: "all",
					conditions: [
						{ key: "status", op: "is", value: ["todo"] },
						{ key: "estimate", op: "is", value: null },
					],
				},
			}),
		)
		expect(s.model.open).toBe("1")
	})

	it("ticks a choice, changes the operator, and removes a condition", () => {
		const s = Story.start(FilterBar, props())
		s.send(FilterBarMessage.ToggledChoice({ index: 0, choice: "done", on: true }))
		s.emitted(
			FilterBarEvents.ChangedFilter({
				filter: { match: "all", conditions: [{ key: "status", op: "is", value: ["todo", "done"] }] },
			}),
		)
		s.send(FilterBarMessage.ChangedOperator({ index: 0, op: "isEmpty" }))
		s.emitted(
			FilterBarEvents.ChangedFilter({
				filter: { match: "all", conditions: [{ key: "status", op: "isEmpty", value: ["todo"] }] },
			}),
		)
		s.send(FilterBarMessage.RemovedCondition({ index: 0 }))
		s.emitted(FilterBarEvents.ChangedFilter({ filter: { match: "all", conditions: [] } }))
	})

	it("saves to the view, saves as a new one, and resets", () => {
		const changed: Filter = { match: "any", conditions: [{ key: "flagged", op: "is", value: true }] }
		const s = Story.start(FilterBar, props({ filter: changed }))
		s.send(FilterBarMessage.ClickedSaveView())
		s.emitted(FilterBarEvents.RequestedSaveView({ view: "mine", label: "Mine", filter: changed }))
		s.send(FilterBarMessage.UpdatedViewName({ name: " Flagged " })).send(FilterBarMessage.SubmittedNewView({}))
		s.emitted(FilterBarEvents.RequestedSaveView({ view: null, label: "Flagged", filter: changed }))
		s.send(FilterBarMessage.ClickedResetView())
		s.emitted(FilterBarEvents.ChangedFilter({ filter: views[1]!.filter }))
	})

	it("changes nothing in views while they're locked", () => {
		const s = Story.start(FilterBar, props({ locked: "Views are locked" }))
		s.send(FilterBarMessage.ClickedSaveView())
		s.send(FilterBarMessage.SubmittedNewView({ label: "X" }))
		s.send(FilterBarMessage.ClickedDeleteView({ view: "mine" }))
		expect(s.current.emitted).toEqual([])
	})
})

const PageMessage = UiSchema.TaggedEnum({
	ChangedFilterPage: { filter: Filter },
	SavedViewPage: { view: Schema.NullOr(Schema.String) },
})

const Page = Html.component({
	name: "Page",
	props: Schema.Struct({ view: Schema.String }),
	model: Schema.Struct({ filter: Filter, saved: Schema.Array(Schema.String) }),
	message: PageMessage,
}).make({
	init: ($) => ({ filter: views.find((v) => v.id === $.props.view)!.filter, saved: [] }),
	update: {
		ChangedFilterPage: ($, { filter }) => $.evolve({ filter }),
		SavedViewPage: ($, { view }) => $.evolve({ saved: (s) => [...s, view ?? "new"] }),
	},
	view: (h, model) =>
		h.div.children(
			FilterBar(h, {
				props: props({ filter: model.filter, view: h.props.view }),
				onEmit: {
					ChangedFilter: ({ filter }) => PageMessage.ChangedFilterPage({ filter }),
					SelectedView: () => undefined,
					RequestedSaveView: ({ view }) => PageMessage.SavedViewPage({ view }),
					RequestedDeleteView: () => undefined,
				},
			}),
			h.output.children(`saved=${model.saved.join("|")}`),
		),
})

const run = <A, E>(effect: Effect.Effect<A, E, TestHost.TestHost | Scope.Scope>) =>
	Effect.runPromise(effect.pipe(Effect.scoped, Effect.provide(TestHost.layer())))

const setup = (view: string) =>
	Effect.gen(function* () {
		const registry = Agent.makeRegistry()
		const tools = makeTools({
			registry,
			allow: { actions: ["FilterBar.*"] },
			policy: { decide: (step) => Effect.succeed(step.consequential ? "refuse" : "allow") },
		})
		const tool = (name: string) => (input: { readonly [key: string]: Agent.Json }) =>
			Effect.promise(() =>
				tools.find((t) => t.name === name)!.execute(input, new AbortController().signal),
			) as Effect.Effect<any>
		const root = yield* TestHost.mount(Page, { view }).pipe(
			Effect.provide(Layer.succeed(Agent.AgentRegistry, registry)),
		)
		yield* TestHost.settle
		return { tool, root }
	})

describe("FilterBar's agent contract", () => {
	it("sets a whole filter, checked against each field's operators", () =>
		run(
			Effect.gen(function* () {
				const { tool } = yield* setup("mine")
				const bad = yield* tool("page_act")({
					steps: [
						{
							id: "filter:Tasks",
							action: "SetFilter",
							input: { filter: { match: "all", conditions: [{ key: "estimate", op: "hasAny", value: ["1"] }] } },
						},
					],
				})
				expect(bad.results[0].error).toContain("Estimate takes")
				const ok = yield* tool("page_act")({
					steps: [
						{
							id: "filter:Tasks",
							action: "SetFilter",
							input: { filter: { match: "all", conditions: [{ key: "estimate", op: "gt", value: 2 }] } },
						},
					],
				})
				expect(ok.results[0].after.described).toEqual(["Estimate > 2"])
				expect(ok.results[0].after.unsaved).toBe(true)
			}),
		))

	it("saves a personal view at once, but a shared one waits for a person", () =>
		run(
			Effect.gen(function* () {
				const mine = yield* setup("mine")
				yield* mine.tool("page_act")({
					steps: [{ id: "filter:Tasks", action: "AddedCondition", input: { key: "flagged" } }],
				})
				yield* mine.tool("page_act")({ steps: [{ id: "filter:Tasks", action: "ClickedSaveView", input: {} }] })
				yield* TestHost.settle
				expect(mine.root.text()).toContain("saved=mine")
				const shared = yield* setup("all")
				yield* shared.tool("page_act")({
					steps: [{ id: "filter:Tasks", action: "AddedCondition", input: { key: "flagged" } }],
				})
				const refused = yield* shared.tool("page_act")({
					steps: [{ id: "filter:Tasks", action: "ClickedSaveView", input: {}, target: { view: "all" } }],
				})
				expect(refused.results[0].error).toContain("needs a person to confirm")
			}),
		))
})

describe("FilterBar on the server", () => {
	it("renders a search landmark with views and condition chips", async () => {
		const { html } = await Effect.runPromise(HtmlServer.renderToHtml(Page, { view: "mine" }))
		expect(html).toContain('role="search"')
		expect(html).toContain('aria-current="true"')
		expect(html).toContain('aria-label="Edit filter: Status is any of Todo"')
		expect(html).toContain("popovertarget=")
	})
})
