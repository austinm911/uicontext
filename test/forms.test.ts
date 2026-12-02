import { Option, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { describe, expect, it } from "vitest"
import { addRow, make, moveRow, removeRow } from "../src/forms/Form.ts"
import { goToStep, nextStep, previousStep, skipStep, startWizard } from "../src/forms/Wizard.ts"

const email = Schema.Trim.check(
	Schema.isNonEmpty({ message: "Enter an email address" }),
	Schema.isPattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/u, { message: "Enter an email address, like sam@example.com" }),
).annotate({ title: "Email" })

const Workspace = make(
	Schema.Struct({
		name: Schema.Trim.check(Schema.isNonEmpty({ message: "Name your workspace" }), Schema.isMaxLength(10)).annotate({ title: "Workspace name" }),
		slug: Schema.String.check(Schema.isMinLength(3)).annotate({ title: "Workspace URL" }),
		seats: Schema.FiniteFromString.check(Schema.isInt(), Schema.isBetween({ minimum: 1, maximum: 500 })).annotate({ title: "Seats" }),
		region: Schema.Literals(["us", "eu"]).annotate({ title: "Region", message: "Choose a region" }),
		note: Schema.optionalKey(Schema.String.check(Schema.isMaxLength(5))),
		invites: Schema.Array(Schema.Struct({ id: Schema.String, email })).check(
			Schema.makeFilter((rows) => {
				const seen = new Set<string>()
				return rows.flatMap((row, index) => {
					if (seen.has(row.email.toLowerCase())) return [{ path: [index, "email"], issue: "Already in the list" }]
					seen.add(row.email.toLowerCase())
					return []
				})
			}),
		),
	}).check(Schema.makeFilter((w) => (w.region === "eu" && w.seats > 100 ? { path: ["seats"], issue: "EU workspaces hold up to 100 seats" } : undefined))),
)

const empty = { name: "", slug: "", seats: "", region: "", note: "", invites: [{ id: "r1", email: "" }] }

describe("form from a Schema", () => {
	it("shows nothing until a submit, then every error in the form's order, in plain words", () => {
		const state = Workspace.init(empty)
		expect(Workspace.validate(state).errors).toEqual([])
		expect(Workspace.validate(state).invalid).toBe(true)
		const tried = Workspace.validate(Workspace.submit(state))
		expect(tried.errors.map((e) => [e.label, e.message])).toEqual([
			["Workspace name", "Name your workspace"],
			["Workspace URL", "Workspace URL is required"],
			["Seats", "Seats is required"],
			["Region", "Choose a region"],
			["Email in row 1", "Enter an email address"],
		])
		expect(tried.firstError()).toBe("name")
	})

	it("says what a check means when it has no message of its own", () => {
		let state = Workspace.submit(Workspace.init(empty))
		state = Workspace.change(state, "slug", "ab")
		state = Workspace.change(state, "seats", "ten")
		state = Workspace.change(state, "note", "too long")
		const fields = Workspace.validate(state)
		expect(fields.field("slug").error).toBe("Use at least 3 characters")
		expect(fields.field("seats").error).toBe("Enter a number")
		expect(Workspace.validate(Workspace.change(state, "seats", "1.5")).field("seats").error).toBe("Enter a whole number")
		expect(Workspace.validate(Workspace.change(state, "seats", "900")).field("seats").error).toBe("Enter a number from 1 to 500")
		expect(fields.field("note").error).toBe("Use 5 characters or fewer")
		// an optional field may stay empty
		expect(Workspace.validate(Workspace.change(state, "note", "")).field("note").error).toBeUndefined()
	})

	it("shows a field's error once it was typed in and left, not when tabbed past", () => {
		let state = Workspace.blur(Workspace.init(empty), "name")
		expect(Workspace.validate(state).field("name").error).toBeUndefined()
		state = Workspace.change(state, "slug", "a")
		expect(Workspace.validate(state).field("slug").error).toBeUndefined()
		state = Workspace.blur(state, "slug")
		expect(Workspace.validate(state).field("slug").error).toBe("Use at least 3 characters")
	})

	it("runs checks on the whole form, and on a list, even while other fields are wrong", () => {
		let state = Workspace.submit(Workspace.init({ ...empty, invites: [{ id: "a", email: "sam@x.co" }, { id: "b", email: "" }, { id: "c", email: "SAM@x.co" }] }))
		state = Workspace.change(state, "region", "eu")
		state = Workspace.change(state, "seats", "200")
		const checked = Workspace.validate(state)
		expect(checked.field("seats").error).toBe("EU workspaces hold up to 100 seats")
		expect(checked.field("invites.c.email").error).toBe("Already in the list")
		expect(checked.field("invites.b.email").error).toBe("Enter an email address")
	})

	it("keeps a row's error and touch with the row when rows move or go", () => {
		let state = Workspace.init({ ...empty, invites: [{ id: "a", email: "x" }, { id: "b", email: "" }] })
		state = Workspace.blur(Workspace.change(state, "invites.a.email", "nope"), "invites.a.email")
		state = moveRow(state, "invites", "a", 1)
		expect(state.values.invites.map((r) => r.id)).toEqual(["b", "a"])
		expect(Workspace.validate(state).field("invites.a.email").error).toBe("Enter an email address, like sam@example.com")
		const checked = Workspace.validate(Workspace.submit(state))
		expect(checked.errors.map((e) => e.label)).toContain("Email in row 2")
		state = removeRow(state, "invites", "a")
		expect(state.touched).toEqual([])
		state = addRow(state, "invites", { id: "c", email: "" } as never)
		expect(state.values.invites.map((r) => r.id)).toEqual(["b", "c"])
	})

	it("waits for an async check, and takes its answer only for the value it was about", () => {
		let state = Workspace.init({ name: "Acme", slug: "acme", seats: "5", region: "us", note: "", invites: [] })
		expect(Workspace.validate(state, { slug: AsyncResult.initial(true) }).validating).toBe(true)
		expect(Option.isNone(Workspace.validate(state, { slug: AsyncResult.initial(true) }).value)).toBe(true)
		state = Workspace.submit(state)
		expect(Workspace.validate(state, { slug: AsyncResult.success(["acme is taken"]) }).field("slug").error).toBe("acme is taken")
		const free = Workspace.validate(state, { slug: AsyncResult.success([]) })
		expect(free.field("slug").checked).toBe(true)
		expect(Option.getOrThrow(free.value)).toEqual({ name: "Acme", slug: "acme", seats: 5, region: "us", invites: [] })
	})

	it("puts the server's errors on their fields until they change, and one about the form in the summary", () => {
		let state = Workspace.init({ name: "Acme", slug: "acme", seats: "5", region: "us", note: "", invites: [] })
		state = Workspace.reject(state, { slug: "Someone just took this URL", "": "The server is busy. Try again." })
		const checked = Workspace.validate(state)
		expect(checked.field("slug").error).toBe("Someone just took this URL")
		expect(checked.formError).toBe("The server is busy. Try again.")
		expect(Option.isNone(checked.value)).toBe(true)
		expect(Workspace.validate(Workspace.change(state, "slug", "acme-2")).field("slug").error).toBeUndefined()
	})

	it("knows what changed since the last save, and goes back to it", () => {
		let state = Workspace.init({ name: "Acme", slug: "acme", seats: "5", region: "us", note: "", invites: [] })
		state = Workspace.change(state, "name", "Acme Co")
		expect(Workspace.validate(state).changed).toEqual(["name"])
		state = Workspace.change(state, "name", "Acme")
		expect(Workspace.validate(state).dirty).toBe(false)
		state = Workspace.change(state, "seats", "6")
		expect(Workspace.discard(state).values.seats).toBe("5")
		expect(Workspace.validate(Workspace.saved(state)).dirty).toBe(false)
	})

	it("can name a field by the values, as a region is a State in one country and a County in another", () => {
		const checked = Workspace.validate(Workspace.submit(Workspace.init(empty)), {}, { region: "State" })
		expect(checked.errors.find((e) => e.path === "region")?.label).toBe("State")
	})
})

describe("wizard", () => {
	const steps = [{ id: "a", title: "A" }, { id: "b", title: "B", optional: true }, { id: "c", title: "C" }]

	it("moves on, skips an optional step, goes back, and never jumps past the first open step", () => {
		let state = startWizard(steps)
		expect(goToStep(steps, state, "c").step).toBe("a")
		state = nextStep(steps, state)
		state = skipStep(steps, state)
		expect(state).toEqual({ step: "c", done: ["a", "b"], skipped: ["b"] })
		state = previousStep(steps, state)
		expect(state.step).toBe("b")
		state = nextStep(steps, state)
		expect(state.skipped).toEqual([])
		expect(goToStep(steps, state, "a").step).toBe("a")
	})
})
