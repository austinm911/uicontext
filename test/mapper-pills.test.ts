import { HtmlCommand } from "@effect/ui/html"
import { Story } from "@effect/ui/testing"
import { Effect, type Scope } from "effect"
import { describe, it } from "vitest"
import { encodeConditions, StepConfigurator, StepConfiguratorEvents, type StepConfiguratorProps } from "../src/kit/Mapper.ts"

const scoped = <A, E>(effect: Effect.Effect<A, E, Scope.Scope>) => Effect.runPromise(Effect.scoped(effect))

const props: StepConfiguratorProps = {
	id: "s2",
	title: "2. Create contact",
	app: { value: "crm", options: [{ value: "crm", label: "CRM" }] },
	fields: [
		{ id: "email", label: "Email", kind: "text", value: "To: {{1.email}} now" },
		{ id: "stage", label: "Stage", kind: "select", mappable: true, value: "{{1.email}}", options: [{ value: "lead", label: "Lead" }] },
		{ id: "rules", label: "Rules", kind: "conditions", value: "", operators: [{ value: "gt", label: "is more than" }, { value: "exists", label: "exists", unary: true }] },
	],
	data: [{ step: "1", label: "1. Form", fields: [{ path: "email", label: "Email", type: "email", sample: "grace@example.com" }] }],
	can: ["test"],
}

describe("StepConfigurator's pill fields, conditions and catalog", () => {
	it("takes a pill out with Backspace at the start of the text after it, or with its remove button", () =>
		scoped(Effect.gen(function* () {
			const s = yield* Story.make(StepConfigurator, props)
			s.send({ _tag: "PressedSegmentKey", field: "email", segment: 1, key: "Backspace", start: 0, end: 0 }).emitted(
				StepConfiguratorEvents.RequestedField({ id: "s2", field: "email", value: "To:  now" }),
			)
			s.resolve(HtmlCommand.Focus, { found: true }).resolve(HtmlCommand.Select, { found: true })
			const t = yield* Story.make(StepConfigurator, props)
			t.send({ _tag: "ClickedRemoveToken", field: "email", index: 0 }).emitted(
				StepConfiguratorEvents.RequestedField({ id: "s2", field: "email", value: "To:  now" }),
			)
			t.resolve(HtmlCommand.Focus, { found: true }).resolve(HtmlCommand.Select, { found: true })
		})))

	it("inserts data at the caret in the text after a pill", () =>
		scoped(Effect.gen(function* () {
			const s = yield* Story.make(StepConfigurator, props)
			s.send({ _tag: "MovedCaret", field: "email", segment: 1, caret: 1 })
			s.send({ _tag: "InsertedData", field: "email", token: "{{1.email}}" }).emitted(
				StepConfiguratorEvents.RequestedField({ id: "s2", field: "email", value: "To: {{1.email}} {{1.email}}now" }),
			)
			s.resolve(HtmlCommand.Focus, { found: true }).resolve(HtmlCommand.Select, { found: true })
		})))

	it("adds a rule, clears the value of a comparison that takes none, and empties a custom value it leaves", () =>
		scoped(Effect.gen(function* () {
			const s = yield* Story.make(StepConfigurator, props)
			s.send({ _tag: "ClickedAddRule", field: "rules" }).emitted(
				StepConfiguratorEvents.RequestedField({
					id: "s2", field: "rules",
					value: encodeConditions({ match: "all", rules: [{ left: "", op: "", right: "" }, { left: "", op: "", right: "" }] }),
				}),
			)
			const withRule = yield* Story.make(StepConfigurator, {
				...props,
				fields: [{ ...props.fields![2]!, value: encodeConditions({ match: "all", rules: [{ left: "{{1.email}}", op: "gt", right: "3" }] }) }],
			})
			withRule.send({ _tag: "ChoseOperator", field: "rules", index: 0, op: "exists" }).emitted(
				StepConfiguratorEvents.RequestedField({
					id: "s2", field: "rules", value: encodeConditions({ match: "all", rules: [{ left: "{{1.email}}", op: "exists", right: "" }] }),
				}),
			)
			s.send({ _tag: "ClickedCustom", field: "stage", custom: false }).emitted(
				StepConfiguratorEvents.RequestedField({ id: "s2", field: "stage", value: "" }),
			)
		})))

	it("picks the app and event from the catalog at once", () =>
		scoped(Effect.gen(function* () {
			const s = yield* Story.make(StepConfigurator, {
				...props,
				app: { value: null, options: [] },
				catalog: { for: "action", apps: [{ id: "crm", name: "CRM", category: "Sales", events: [{ id: "create", label: "Create contact", kind: "action" }] }] },
			})
			s.send({ _tag: "PickedStepPicker", app: "crm", event: "create" }).emitted(
				StepConfiguratorEvents.RequestedAppEvent({ id: "s2", app: "crm", event: "create" }),
			)
		})))
})
