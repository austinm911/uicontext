import { UiSchema } from "@effect/ui"
import { Html, HtmlCommand, HtmlServer } from "@effect/ui/html"
import { Story, TestHost } from "@effect/ui/testing"
import { Effect, Layer, Schema, type Scope } from "effect"
import { describe, expect, it } from "vitest"
import * as Agent from "../src/agent/Agent.ts"
import { makeTools } from "../src/agent/AgentPage.ts"
import { Item, Outcome, type Property, Value } from "../src/kit/Property.ts"
import { Table, TableEvents, TableMessage, type TableProps } from "../src/kit/Table.ts"
import { renderHtml } from "./kitHarness.ts"

// K-TABLE: its logic as Stories, its server-rendered HTML, and its agent contract on TestHost.

const properties: ReadonlyArray<Property> = [
	{
		key: "status",
		label: "Status",
		kind: "select",
		options: [
			{ value: "todo", label: "Todo" },
			{ value: "doing", label: "In Progress" },
			{ value: "done", label: "Done" },
		],
	},
	{ key: "budget", label: "Budget", kind: "number" },
	{ key: "days", label: "Days", kind: "number", readOnly: "Computed from Due" },
	{ key: "summary", label: "Summary", kind: "text" },
	{ key: "shipped", label: "Shipped", kind: "checkbox" },
]

const item = (n: number, status: string): Item => ({
	id: `p${n}`,
	title: `Project ${n}`,
	values: { status, budget: n * 100, days: n, summary: null, shipped: false },
	cells: n === 2 ? { summary: { action: { id: "run", label: "Run agent" } } } : {},
})

const items = [item(1, "todo"), item(2, "doing"), item(3, "todo"), item(4, "done")]

const props = (extra: Partial<TableProps> = {}): TableProps => ({
	label: "Projects",
	items,
	properties,
	title: { label: "Project", editable: true },
	resizable: true,
	actions: [
		{ id: "duplicate", label: "Duplicate" },
		{ id: "trash", label: "Delete", tone: "danger", consequential: true },
	],
	...extra,
})

const key = (k: string, extra: Partial<{ shift: boolean; alt: boolean; mod: boolean }> = {}) =>
	TableMessage.PressedKey({ key: k, shift: false, alt: false, mod: false, ...extra })

describe("Table logic", () => {
	it("focuses a cell on the first click and edits it on the second", () => {
		const s = Story.start(Table, props())
		s.send(TableMessage.PressedCell({ item: "p1", key: "status" }))
		s.send(TableMessage.FocusedCell({ item: "p1", key: "status" }))
		s.send(TableMessage.ClickedCell({ item: "p1", key: "status" }))
		expect(s.model.editing).toBeNull()
		s.send(TableMessage.PressedCell({ item: "p1", key: "status" }))
		s.send(TableMessage.ClickedCell({ item: "p1", key: "status" }))
		expect(s.model.editing).toEqual({ item: "p1", key: "status" })
		s.send(TableMessage.PickedEditorOption({ value: "done" }))
		const request = s.model.pending[0]!.request
		s.emitted(TableEvents.RequestedEdit({ request, item: "p1", key: "status", value: "done" }))
		expect(s.model.editing).toBeNull()
		s.expectExact(HtmlCommand.Focus).resolve(HtmlCommand.Focus, { found: true })
	})

	it("starts an edit with a typed character, and Tab saves and moves right", () => {
		const s = Story.start(Table, props())
		s.send(TableMessage.FocusedCell({ item: "p2", key: "budget" }))
		s.send(key("-"))
		s.resolve(HtmlCommand.Focus, { found: true })
		expect(s.model.editing).toEqual({ item: "p2", key: "budget" })
		expect(s.model.draft).toBe("-")
		s.send(TableMessage.UpdatedDraft({ text: "-50" }))
		s.send(TableMessage.PressedEditorKey({ key: "Tab", shift: false }))
		const request = s.model.pending[0]!.request
		s.emitted(TableEvents.RequestedEdit({ request, item: "p2", key: "budget", value: -50 }))
		expect(s.model.focus).toEqual({ item: "p2", key: "days" })
		expect(s.model.editing).toBeNull()
	})

	it("edits the title when it's editable, and clears a cell with Delete", () => {
		const s = Story.start(Table, props())
		s.send(TableMessage.FocusedCell({ item: "p3", key: "title" }))
		s.send(key("F2"))
		s.resolve(HtmlCommand.Focus, { found: true })
		expect(s.model.draft).toBe("Project 3")
		s.send(TableMessage.UpdatedDraft({ text: "Renamed" })).send(TableMessage.SubmittedDraft())
		const first = s.model.pending[0]!.request
		s.emitted(TableEvents.RequestedEdit({ request: first, item: "p3", key: "title", value: "Renamed" }))
		s.resolve(HtmlCommand.Focus, { found: true })
		s.send(TableMessage.FocusedCell({ item: "p3", key: "budget" }))
		s.send(key("Delete"))
		const second = s.model.pending.at(-1)!.request
		s.emitted(TableEvents.RequestedEdit({ request: second, item: "p3", key: "budget", value: null }))
	})

	it("won't edit a computed column or a read-only table", () => {
		const s = Story.start(Table, props())
		s.send(TableMessage.FocusedCell({ item: "p1", key: "days" }))
		s.send(key("5"))
		expect(s.model.editing).toBeNull()
		const r = Story.start(Table, props({ readOnly: "You can view this table, not edit it." }))
		r.send(TableMessage.FocusedCell({ item: "p1", key: "budget" }))
		r.send(key("Enter"))
		expect(r.model.editing).toBeNull()
		r.send(TableMessage.CommittedEdit({ item: "p1", key: "budget", value: 5 }))
		expect(r.model.pending).toEqual([])
	})

	it("pastes a block of tab-separated text, one request per cell, skipping read-only cells", () => {
		const s = Story.start(Table, props())
		s.send(TableMessage.FocusedCell({ item: "p1", key: "status" }))
		s.send(TableMessage.PastedText({ text: "Done\t700\t9\nin progress\t800\t9\n" }))
		const sent = s.model.pending.map((e) => [e.item, e.key, e.value])
		expect(sent).toEqual([
			["p1", "status", "done"],
			["p1", "budget", 700],
			["p2", "budget", 800],
		])
		expect(s.current.emitted).toHaveLength(3)
	})

	it("cycles a header's sort, and resizes a column with Alt+Arrow", () => {
		const s = Story.start(Table, props())
		s.send(TableMessage.ClickedHeader({ key: "budget" }))
		s.emitted(TableEvents.RequestedSort({ sort: { key: "budget", direction: "asc" } }))
		const sorted = Story.start(Table, props({ sort: { key: "budget", direction: "asc" } }))
		sorted.send(TableMessage.ClickedHeader({ key: "budget" }))
		sorted.emitted(TableEvents.RequestedSort({ sort: { key: "budget", direction: "desc" } }))
		const desc = Story.start(Table, props({ sort: { key: "budget", direction: "desc" } }))
		desc.send(TableMessage.ClickedHeader({ key: "budget" }))
		desc.emitted(TableEvents.RequestedSort({ sort: null }))
		desc.send(key("ArrowRight", { alt: true }))
		desc.emitted(TableEvents.ResizedColumn({ key: "budget", width: 126 }))
		expect(desc.model.widths).toEqual({ budget: 126 })
	})

	it("adds a column and runs a column's action", () => {
		const s = Story.start(
			Table,
			props({ addColumn: "Add a field", columnActions: [{ id: "hide", label: "Hide field" }] }),
		)
		s.send(TableMessage.ClickedAddColumn())
		s.emitted(TableEvents.RequestedAddColumn())
		s.send(TableMessage.ToggledColumnMenu({ key: "budget", open: true }))
		expect(s.model.columnMenu).toBe("budget")
		s.send(TableMessage.ClickedColumnAction({ key: "budget", action: "hide" }))
		s.emitted(TableEvents.RequestedColumnAction({ key: "budget", action: "hide" }))
		expect(s.model.columnMenu).toBeNull()
		s.send(TableMessage.ClickedColumnAction({ key: "budget", action: "nope" }))
		expect(s.current.emitted).toEqual([])
	})

	it("groups rows under headers that fold with Left and open with Right, and adds into a group", () => {
		const s = Story.start(Table, props({ groupBy: "status", create: "Add a project" }))
		s.send(TableMessage.FocusedCell({ item: "g:todo", key: "title" }))
		s.send(key("ArrowLeft"))
		expect(s.model.collapsed).toEqual(["todo"])
		s.send(key("ArrowDown"))
		// the folded group's rows are skipped: the next entry is the next group's header
		expect(s.model.focus).toEqual({ item: "g:doing", key: "title" })
		s.resolve(HtmlCommand.Focus, { found: true })
		s.send(key("ArrowDown"))
		expect(s.model.focus).toEqual({ item: "p2", key: "title" })
		s.resolve(HtmlCommand.Focus, { found: true })
		s.send(TableMessage.FocusedCell({ item: "g:todo", key: "title" }))
		s.send(key("ArrowRight"))
		expect(s.model.collapsed).toEqual([])
		s.send(TableMessage.ClickedCreate({ group: "doing" }))
		s.emitted(TableEvents.RequestedCreate({ group: "doing" }))
		s.send(TableMessage.ClickedCreate({}))
		s.emitted(TableEvents.RequestedCreate({}))
	})

	it("pastes down the open rows only, past a folded group", () => {
		const s = Story.start(Table, props({ groupBy: "status" }))
		s.send(TableMessage.ToggledGroup({ group: "doing" }))
		s.send(TableMessage.FocusedCell({ item: "p3", key: "budget" }))
		s.send(TableMessage.PastedText({ text: "1\n2\n" }))
		expect(s.model.pending.map((e) => [e.item, e.value])).toEqual([
			["p3", 1],
			["p4", 2],
		])
	})

	it("presses a cell's button, by click or Mod+Enter", () => {
		const s = Story.start(Table, props())
		s.send(TableMessage.ClickedCellAction({ item: "p2", key: "summary", action: "run" }))
		s.emitted(TableEvents.RequestedCellAction({ item: "p2", key: "summary", action: "run" }))
		s.send(TableMessage.FocusedCell({ item: "p2", key: "summary" }))
		s.send(key("Enter", { mod: true }))
		s.emitted(TableEvents.RequestedCellAction({ item: "p2", key: "summary", action: "run" }))
		s.send(TableMessage.ClickedCellAction({ item: "p1", key: "summary", action: "run" }))
		expect(s.current.emitted).toEqual([])
	})

	it("selects rows with Shift+Space and Mod+A, and moves into the header with ArrowUp", () => {
		const s = Story.start(Table, props())
		s.send(TableMessage.FocusedCell({ item: "p2", key: "title" }))
		s.send(key(" ", { shift: true }))
		s.emitted(TableEvents.Selected({ items: ["p2"] }))
		s.send(key("a", { mod: true }))
		s.emitted(TableEvents.Selected({ items: ["p1", "p2", "p3", "p4"] }))
		s.send(TableMessage.ClickedAction({ action: "trash" }))
		s.emitted(TableEvents.RequestedAction({ action: "trash", items: ["p1", "p2", "p3", "p4"] }))
		s.send(TableMessage.FocusedCell({ item: "p1", key: "budget" }))
		s.send(key("ArrowUp"))
		expect(s.model.focus).toEqual({ item: ":header", key: "budget" })
	})
})

// --- a page that owns the rows and answers edits, as an app does ---

const PageMessage = UiSchema.TaggedEnum({
	RequestedEditTable: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
	RequestedCellActionTable: { item: Schema.String, key: Schema.String, action: Schema.String },
})

const Page = Html.component({
	name: "Page",
	props: Schema.Struct({ refuse: Schema.Boolean, count: Schema.Number }),
	model: Schema.Struct({
		items: Schema.Array(Item),
		outcomes: Schema.Array(Outcome),
		ran: Schema.Array(Schema.String),
	}),
	message: PageMessage,
}).make({
	init: ($) => ({
		items: Array.from({ length: $.props.count }, (_, i) => item(i + 1, ["todo", "doing", "done"][i % 3]!)),
		outcomes: [],
		ran: [],
	}),
	update: {
		RequestedEditTable: ($, { request, item: id, key: k, value }) =>
			$.props.refuse
				? $.evolve({ outcomes: (o) => [...o, { _tag: "Refused" as const, request, reason: "A budget can't be negative." }] })
				: $.evolve({
						items: (all) => all.map((i) => (i.id === id ? { ...i, values: { ...i.values, [k]: value } } : i)),
					}),
		RequestedCellActionTable: ($, { item: id, key: k, action }) =>
			$.evolve({ ran: (r) => [...r, `${action}:${id}.${k}`] }),
	},
	view: (h, model) =>
		h.div.children(
			Table(h, {
				props: {
					...props({ items: model.items, outcomes: model.outcomes, sort: { key: "budget", direction: "desc" } }),
					agentId: "projects",
				},
				onEmit: {
					RequestedEdit: (e) => PageMessage.RequestedEditTable(e),
					RequestedCellAction: (e) => PageMessage.RequestedCellActionTable(e),
					RequestedOpen: () => undefined,
					RequestedAction: () => undefined,
					RequestedCreate: () => undefined,
					RequestedSort: () => undefined,
					ResizedColumn: () => undefined,
					RequestedAddColumn: () => undefined,
					RequestedColumnAction: () => undefined,
					Selected: () => undefined,
				},
			}),
			h.output.children(`ran=${model.ran.join("|")}`),
		),
})

const run = <A, E>(effect: Effect.Effect<A, E, TestHost.TestHost | Scope.Scope>) =>
	Effect.runPromise(effect.pipe(Effect.scoped, Effect.provide(TestHost.layer())))

const setup = (refuse: boolean) =>
	Effect.gen(function* () {
		const registry = Agent.makeRegistry()
		const tools = makeTools({
			registry,
			allow: { actions: ["Table.*"] },
			policy: { decide: (step) => Effect.succeed(step.consequential ? "refuse" : "allow") },
		})
		const tool = (name: string) => (input: { readonly [key: string]: Agent.Json }) =>
			Effect.promise(() =>
				tools.find((t) => t.name === name)!.execute(input, new AbortController().signal),
			) as Effect.Effect<any>
		const root = yield* TestHost.mount(Page, { refuse, count: 4 }).pipe(
			Effect.provide(Layer.succeed(Agent.AgentRegistry, registry)),
		)
		yield* TestHost.settle
		return { root, tool }
	})

describe("Table's agent contract", () => {
	it("snapshots the columns and rows in the shown order", () =>
		run(
			Effect.gen(function* () {
				const { tool } = yield* setup(false)
				const snapshot = yield* tool("page_snapshot")({})
				const table = snapshot.components[0]
				expect(table.id).toBe("projects")
				expect(table.state.rows).toBe(4)
				expect(table.state.columns[2]).toEqual({
					key: "days",
					label: "Days",
					kind: "number",
					readOnly: "Computed from Due",
				})
				expect(table.state.sort).toEqual({ key: "budget", direction: "desc" })
				expect(table.state.shown[0]).toEqual({
					id: "p4",
					title: "Project 4",
					values: { status: "Todo", budget: "400", days: "4", summary: "", shipped: "No" },
				})
			}),
		))

	it("edits a cell and waits for the value; a refusal puts the old one back", () =>
		run(
			Effect.gen(function* () {
				const ok = yield* setup(false)
				const done = yield* ok.tool("page_act")({
					steps: [{ id: "projects", action: "CommittedEdit", input: { item: "p1", key: "budget", value: 9000 } }],
				})
				expect(done.results[0].after.shown[0]).toMatchObject({ id: "p1", values: { budget: "9,000" } })
				const no = yield* setup(true)
				const refused = yield* no.tool("page_act")({
					steps: [{ id: "projects", action: "CommittedEdit", input: { item: "p1", key: "budget", value: -5 } }],
				})
				expect(refused.results[0].after.refused).toEqual([
					{ item: "p1", key: "budget", message: "A budget can't be negative." },
				])
				const locked = yield* no.tool("page_act")({
					steps: [{ id: "projects", action: "CommittedEdit", input: { item: "p1", key: "days", value: 2 } }],
				})
				expect(locked.results[0].error).toBe("Computed from Due")
			}),
		))

	it("presses a cell's button, and a destructive action waits for a person", () =>
		run(
			Effect.gen(function* () {
				const { tool, root } = yield* setup(false)
				yield* tool("page_act")({
					steps: [
						{ id: "projects", action: "ClickedCellAction", input: { item: "p2", key: "summary", action: "run" } },
					],
				})
				yield* TestHost.settle
				expect(root.text()).toContain("ran=run:p2.summary")
				const missing = yield* tool("page_act")({
					steps: [
						{ id: "projects", action: "ClickedCellAction", input: { item: "p1", key: "summary", action: "run" } },
					],
				})
				expect(missing.results[0].error).toContain("no run button")
				const refused = yield* tool("page_act")({
					steps: [
						{ id: "projects", action: "RequestedSelection", input: { items: ["p1"] } },
						{
							id: "projects",
							action: "ClickedAction",
							input: { action: "trash" },
							target: { selected: ["p1"] },
						},
					],
				})
				expect(refused.results[1].error).toContain("needs a person to confirm")
			}),
		))
})

describe("Table on the server", () => {
	it("renders a grid with a header, the first rows of a long table, and one Tab stop", async () => {
		const { html } = await Effect.runPromise(HtmlServer.renderToHtml(Page, { refuse: false, count: 2000 }))
		expect(html).toContain('role="grid"')
		expect(html).toContain('aria-label="Projects"')
		expect(html).toContain('aria-rowcount="2001"')
		expect(html).toContain('aria-sort="descending"')
		expect(html).toContain("Project 2000<")
		expect(html).not.toContain("Project 1<")
		expect(html.match(/tabindex="0"/gu)?.length ?? 0).toBeLessThanOrEqual(2)
		expect(html).toContain('aria-readonly="true"')
	})

	it("renders a grouped table as a treegrid with group rows", async () => {
		const html = await renderHtml(Table, props({ groupBy: "status" }))
		expect(html).toContain('role="treegrid"')
		expect(html).toMatch(/aria-level="1"[^>]*aria-expanded="true"|aria-expanded="true"[^>]*aria-level="1"/u)
		expect(html).toContain('aria-label="Status: Todo, 2 rows"')
		expect(html).toContain('aria-level="2"')
	})
})
