import { HtmlCommand, HtmlServer } from "effect/ui/html"
import { Story } from "effect/ui/testing"
import { Effect, type Scope } from "effect"
import { describe, expect, it } from "vitest"
import { StepPicker, type StepPickerApp, StepPickerEvents } from "../src/kit/StepPicker.ts"

const scoped = <A, E>(effect: Effect.Effect<A, E, Scope.Scope>) => Effect.runPromise(Effect.scoped(effect))

const apps: ReadonlyArray<StepPickerApp> = [
	{ id: "filter", name: "Filter", category: "Built-in tools", builtIn: true, events: [{ id: "only-if", label: "Only continue if…", kind: "action" }] },
	{ id: "forms", name: "Forms", category: "Forms", events: [{ id: "new", label: "New form response", kind: "trigger" }] },
	{
		id: "chat", name: "Team Chat", category: "Communication",
		events: [
			{ id: "new-message", label: "New message", kind: "trigger" },
			{ id: "send", label: "Send channel message", kind: "action" },
			{ id: "dm", label: "Send direct message", kind: "action" },
		],
	},
	{ id: "billing", name: "Billing", category: "Payments", events: [{ id: "invoice", label: "Create invoice", kind: "action", disabled: "Needs the Team plan" }, { id: "refund", label: "Refund", kind: "action" }] },
	{ id: "warehouse", name: "Data Warehouse", category: "Databases", disabled: "Your admin hasn’t allowed this app.", events: [{ id: "insert", label: "Insert rows", kind: "action" }] },
]

describe("StepPicker", () => {
	it("finds apps and their events by what they do, and picks with the keyboard", () =>
		scoped(Effect.gen(function* () {
			const s = yield* Story.make(StepPicker, { apps, for: "action" })
			s.send({ _tag: "UpdatedQuery", query: "send dir" })
			s.send({ _tag: "PressedKey", key: "Enter" }).emitted(StepPickerEvents.RequestedChange({ app: "chat", event: "dm" }))
		})))

	it("lists events first when the search names one, even if an app's description matches too", () =>
		scoped(Effect.gen(function* () {
			const described = apps.map((a) => (a.id === "chat" ? { ...a, description: "Channels and direct messages." } : a))
			const s = yield* Story.make(StepPicker, { apps: described, for: "action" })
			s.send({ _tag: "UpdatedQuery", query: "channel message" })
			s.send({ _tag: "PressedKey", key: "Enter" }).emitted(StepPickerEvents.RequestedChange({ app: "chat", event: "send" }))
		})))

	it("opens an app, skips disabled events, and backs out with Escape before asking to close", () =>
		scoped(Effect.gen(function* () {
			const s = yield* Story.make(StepPicker, { apps, for: "action" })
			s.send({ _tag: "ClickedApp", app: "billing" })
			expect(s.model.app).toBe("billing")
			s.resolve(HtmlCommand.Focus, { found: true })
			s.send({ _tag: "ClickedEvent", app: "billing", event: "invoice" })
			s.send({ _tag: "PressedKey", key: "Enter" }).emitted(StepPickerEvents.RequestedChange({ app: "billing", event: "refund" }))
			s.send({ _tag: "UpdatedQuery", query: "zzz" })
			s.send({ _tag: "PressedKey", key: "Escape" })
			expect(s.model.query).toBe("")
			s.send({ _tag: "PressedKey", key: "Escape" })
			expect(s.model.app).toBe(null)
			s.send({ _tag: "PressedKey", key: "Escape" }).emitted(StepPickerEvents.RequestedClose())
		})))

	it("picks an app's only event at once, and never a blocked app", () =>
		scoped(Effect.gen(function* () {
			const s = yield* Story.make(StepPicker, { apps, for: "action" })
			s.send({ _tag: "ClickedApp", app: "warehouse" })
			expect(s.model.app).toBe(null)
			s.send({ _tag: "ClickedApp", app: "filter" }).emitted(StepPickerEvents.RequestedChange({ app: "filter", event: "only-if" }))
		})))

	it("offers triggers only for the first step, and lists blocked apps with the reason", () =>
		Effect.runPromise(Effect.gen(function* () {
			const { html } = yield* HtmlServer.renderToHtml(StepPicker, { apps, for: "trigger" })
			expect(html).toContain("Forms")
			expect(html).not.toContain(">Filter<")
			const actions = yield* HtmlServer.renderToHtml(StepPicker, { apps, for: "action" })
			expect(actions.html).toContain("Your admin hasn’t allowed this app.")
			expect(actions.html).toContain('role="combobox"')
		})))
})
