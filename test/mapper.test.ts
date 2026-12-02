import { UiSchema } from "@effect/ui"
import { Html, HtmlCommand, HtmlServer } from "@effect/ui/html"
import { Story, TestHost } from "@effect/ui/testing"
import { Effect, Schema, type Scope } from "effect"
import { describe, expect, it } from "vitest"
import { StepConfigurator, StepConfiguratorEvents, type StepConfiguratorProps } from "../src/kit/Mapper.ts"
import { agentPage, run } from "./kitHarness.ts"

const scoped = <A, E>(effect: Effect.Effect<A, E, Scope.Scope>) => Effect.runPromise(Effect.scoped(effect))

const eventChoice = { value: "contact", options: [{ value: "contact", label: "Create contact" }] }

const props: StepConfiguratorProps = {
	id: "s2",
	title: "2. Create contact",
	app: {
		value: "crm",
		options: [
			{ value: "crm", label: "CRM" },
			{ value: "chat", label: "Chat", disabled: "Not allowed by your workspace" },
		],
	},
	event: eventChoice,
	account: { value: "a1", options: [{ value: "a1", label: "Sales" }] },
	fields: [
		{ id: "email", label: "Email", kind: "text", required: true, value: "" },
		{ id: "stage", label: "Stage", kind: "select", value: "lead", options: [{ value: "lead", label: "Lead" }, { value: "customer", label: "Customer" }] },
		{ id: "sync", label: "Sync", kind: "boolean", value: "false" },
	],
	data: [{ step: "1", label: "1. Form", fields: [{ path: "email", label: "Email", sample: "grace@example.com" }] }],
	test: { note: "Uses 1 task." },
	can: ["test", "connect"],
}

describe("StepConfigurator", () => {
	it("asks at once for app, event, account and selects, and skips a blocked app", () =>
		scoped(
			Effect.gen(function* () {
				const s = yield* Story.make(StepConfigurator, props)
				s.send({ _tag: "ChoseApp", value: "chat" })
				s.send({ _tag: "ChoseApp", value: "crm" }).emitted(StepConfiguratorEvents.RequestedApp({ id: "s2", app: "crm" }))
				s.send({ _tag: "ChoseAccount", value: "a1" }).emitted(StepConfiguratorEvents.RequestedAccount({ id: "s2", account: "a1" }))
				s.send({ _tag: "ClickedConnect" }).emitted(StepConfiguratorEvents.RequestedConnect({ id: "s2" }))
				s.send({ _tag: "SetField", field: "sync", value: "true" }).emitted(
					StepConfiguratorEvents.RequestedField({ id: "s2", field: "sync", value: "true" }),
				)
			}),
		))

	it("commits a text field on change, once, and inserts data at the caret", () =>
		scoped(
			Effect.gen(function* () {
				const s = yield* Story.make(StepConfigurator, props)
				s.send({ _tag: "UpdatedField", field: "email", text: "a@b.co", caret: 6 })
				s.send({ _tag: "CommittedField", field: "email" }).emitted(
					StepConfiguratorEvents.RequestedField({ id: "s2", field: "email", value: "a@b.co" }),
				)
				s.send({ _tag: "CommittedField", field: "email" })
				// typing again, then inserting data: the token goes in at the caret and commits at once
				s.send({ _tag: "UpdatedField", field: "email", text: "To: ", caret: 4 })
				s.send({ _tag: "InsertedData", field: "email", token: "{{1.email}}" }).emitted(
					StepConfiguratorEvents.RequestedField({ id: "s2", field: "email", value: "To: {{1.email}}" }),
				)
				expect(s.model.carets.email).toBe(15)
				s.resolve(HtmlCommand.Focus, { found: true }).resolve(HtmlCommand.Select, { found: true })
				// it went out with the insert, so leaving the field sends nothing more
				s.send({ _tag: "CommittedField", field: "email" })
			}),
		))

	it("tests only once the required fields are filled", () =>
		scoped(
			Effect.gen(function* () {
				const empty = yield* Story.make(StepConfigurator, props)
				empty.send({ _tag: "ClickedTest" })
				const filled = yield* Story.make(StepConfigurator, {
					...props,
					fields: [{ id: "email", label: "Email", kind: "text", required: true, value: "{{1.email}}" }],
				})
				filled.send({ _tag: "ClickedTest" }).emitted(StepConfiguratorEvents.RequestedTest({ id: "s2" }))
			}),
		))

	it.each([
		{ label: "absent", event: undefined, ready: true },
		{ label: "unselected", event: { ...eventChoice, value: null }, ready: false },
		{ label: "empty", event: { ...eventChoice, value: "" }, ready: false },
		{ label: "selected", event: eventChoice, ready: true },
	])("gates field rendering and testing when the event selector is $label", ({ event, ready }) =>
		scoped(
			Effect.gen(function* () {
				const configured = {
					...props,
					event,
					account: undefined,
					fields: [
						{
							id: "table",
							label: "Table",
							kind: "select" as const,
							value: "projects",
							required: true,
							options: [{ value: "projects", label: "Projects" }],
						},
					],
				}
				const { html } = yield* HtmlServer.renderToHtml(StepConfigurator, configured)
				expect(html.includes('id="step-s2-field-table"')).toBe(ready)
				expect(html.includes("Test step")).toBe(ready)

				const story = yield* Story.make(StepConfigurator, configured)
				const clicked = story.send({ _tag: "ClickedTest" })
				if (ready) clicked.emitted(StepConfiguratorEvents.RequestedTest({ id: "s2" }))
				else clicked.check(({ emitted }) => expect(emitted).toEqual([]))
			}),
		),
	)

	it("renders blocked options with the reason, the mapped data with its sample, and the test's cost", () =>
		Effect.runPromise(
			Effect.gen(function* () {
				const { html } = yield* HtmlServer.renderToHtml(StepConfigurator, {
					...props,
					fields: [{ id: "email", label: "Email", kind: "text", required: true, value: "{{1.email}} {{9.gone}}" }],
				})
				expect(html).toContain("Chat · Not allowed by your workspace")
				expect(html).toContain("1. Form › Email")
				expect(html).toContain("grace@example.com")
				expect(html).toContain("Missing data")
				expect(html).toContain("Some of this data is no longer available")
				expect(html).toContain("Uses 1 task.")
				expect(html).toContain('aria-label="Insert data into Email"')
			}),
		))

	it("shows the account placeholder until one is chosen, and no empty select when there are none", () =>
		Effect.runPromise(
			Effect.gen(function* () {
				const choose = yield* HtmlServer.renderToHtml(StepConfigurator, {
					...props,
					account: { label: "CRM account", value: null, placeholder: "Choose an account…", options: [{ value: "a1", label: "Sales" }] },
				})
				expect(choose.html).toMatch(/<option[^>]*selected[^>]*>Choose an account…<\/option>/u)
				const none = yield* HtmlServer.renderToHtml(StepConfigurator, {
					...props,
					account: { label: "CRM account", value: null, placeholder: "No CRM account yet. Connect one to use this step.", options: [] },
				})
				expect(none.html).not.toContain('name="s2-account"')
				expect(none.html).toContain("No CRM account yet. Connect one to use this step.")
				expect(none.html).toContain("Connect an account")
			}),
		))
})

const PageMessage = UiSchema.TaggedEnum({ Field: { field: Schema.String, value: Schema.String } })
const Page = Html.component({ name: "Page", model: Schema.Record(Schema.String, Schema.String), message: PageMessage }).make({
	init: () => ({ email: "" }),
	update: { Field: ($, { field, value }) => ({ ...$.model, [field]: value }) },
	view: (h, values) =>
		h.div.children(
			StepConfigurator(h, {
				props: {
					...props,
					fields: [{ id: "email", label: "Email", kind: "text", required: true, value: values.email ?? "" }],
				},
				onEmit: {
					RequestedApp: () => PageMessage.Field({ field: "x", value: "" }),
					RequestedAppEvent: () => undefined,
					RequestedOptions: () => undefined,
					RequestedSample: () => undefined,
					RequestedRename: () => undefined,
					RequestedEvent: () => PageMessage.Field({ field: "x", value: "" }),
					RequestedAccount: () => PageMessage.Field({ field: "x", value: "" }),
					RequestedConnect: () => PageMessage.Field({ field: "x", value: "" }),
					RequestedField: ({ field, value }) => PageMessage.Field({ field, value }),
					RequestedTest: () => PageMessage.Field({ field: "tested", value: "yes" }),
				},
			}),
			h.output.children(`${values.email}|${values.tested ?? "no"}`),
		),
})

describe("StepConfigurator's agent contract", () => {
	it("maps a field with a token and tests the step", () =>
		run(
			Effect.gen(function* () {
				const page = yield* agentPage(Page, {}, ["StepConfigurator.*"])
				const choices = yield* page.query("step:s2")
				expect(JSON.stringify(choices)).toContain("{{1.email}}")
				const refused = yield* page.act({ id: "step:s2", action: "ChoseApp", input: { value: "chat" } })
				expect(refused.results[0].error).toContain("Not allowed")
				const done = yield* page.act({ id: "step:s2", action: "SetField", input: { field: "email", value: "{{1.email}}" } })
				expect(done.results[0].error).toBeUndefined()
				yield* TestHost.settle
				const tested = yield* page.act({ id: "step:s2", action: "ClickedTest" })
				expect(tested.results[0].error).toBeUndefined()
				yield* TestHost.settle
				expect(page.root.text()).toContain("{{1.email}}|yes")
			}),
		))
})
