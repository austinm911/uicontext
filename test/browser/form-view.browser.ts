import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { Outcome } from "../../src/domain/Outcome.ts"
import { type FormConfig, type Property, Value } from "../../src/domain/Record.ts"
import { FormView } from "../../src/kit/FormView.ts"
import { find, mount, until } from "./harness.ts"

const fields: ReadonlyArray<Property> = [
	{ key: "email", label: "Work email", kind: "email" },
	{ key: "size", label: "Team size", kind: "select", options: [{ value: "s", label: "Small" }, { value: "l", label: "Large" }] },
	{ key: "urgency", label: "Urgency", kind: "rating", max: 5 },
	{ key: "consent", label: "I agree to be contacted", kind: "checkbox" },
	{ key: "source", label: "Source", kind: "text" },
]

const form: FormConfig = {
	title: "Report a bug",
	fields: [
		{ key: "title", label: "Summary", required: true },
		{ key: "email", required: true },
		{ key: "size", required: true },
		{ key: "urgency", required: true },
		{ key: "consent", required: true },
		{ key: "source", hidden: true },
	],
	defaults: { source: "Web form" },
	success: "Thanks, we're on it.",
}

const Message = UiSchema.TaggedEnum({
	Submitted: { request: Schema.String, values: Schema.Record(Schema.String, Value) },
	Accepted: {},
})

const Host = Html.component({
	name: "FormViewHost",
	props: Schema.Struct({}),
	model: Schema.Struct({ outcome: Schema.NullOr(Outcome), values: Schema.String, request: Schema.String }),
	message: Message,
}).make({
	init: () => ({ outcome: null, values: "", request: "" }),
	update: {
		Submitted: ($, { request, values }) =>
			$.evolve({ request, values: JSON.stringify(values), outcome: { _tag: "Pending", request } }),
		Accepted: ($) => $.evolve({ outcome: { _tag: "Accepted", request: $.model.request } }),
	},
	view: (h, model) =>
		h.div.children(
			FormView(h, {
				props: { agentId: "bug-form", label: "Report a bug", records: [], fields, view: { layout: "form", form }, outcome: model.outcome },
				onEmit: {
					RequestedSubmit: ({ request, values }) => Message.Submitted({ request, values }),
					RequestedEdit: () => undefined,
					RequestedOpen: () => undefined,
					RequestedCreate: () => undefined,
					RequestedAction: () => undefined,
					RequestedReorder: () => undefined,
					RequestedView: () => undefined,
					Selected: () => undefined,
				},
			}),
			h.output.children(model.values),
			h.button.attrs({ type: "button", id: "accept" }).on("click", Message.Accepted()),
		),
})

let dispose = async () => {}
afterEach(() => dispose())

it("validates on submit, focuses the first invalid field, then submits and thanks", async () => {
	const mounted = mount(Host, {}, { height: 1400 })
	dispose = mounted.dispose
	const root = mounted.root
	const submit = await find<HTMLButtonElement>(root, '[data-action="submit"]')
	submit.click()
	const summary = await find(root, '[role="alert"]')
	expect(summary.textContent).toContain("Fix 5 fields to submit")
	const title = await find<HTMLInputElement>(root, 'input[name="title"]')
	await until(() => document.activeElement === title, "focus on the first invalid field")
	expect(title.getAttribute("aria-invalid")).toBe("true")
	const errorId = title.getAttribute("aria-describedby")!
	expect(document.getElementById(errorId)?.textContent).toContain("Summary is required.")

	await userEvent.type(title, "Export drops the last row")
	const email = root.querySelector<HTMLInputElement>('input[name="email"]')!
	await userEvent.type(email, "not-an-email")
	await userEvent.tab()
	await until(() => email.getAttribute("aria-invalid") === "true", "the email error")
	await userEvent.clear(email)
	await userEvent.type(email, "ana@acme.test")
	await until(() => email.getAttribute("aria-invalid") === null, "the email error clears")
	const small = [...root.querySelectorAll<HTMLButtonElement>('[role="radio"]')].find((b) => b.textContent === "Small")!
	small.click()
	await until(() => small.getAttribute("aria-checked") === "true", "Small picked")
	const three = root.querySelector<HTMLButtonElement>('[aria-label="3 stars"]')!
	await userEvent.click(three)
	await until(() => three.getAttribute("aria-checked") === "true", "3 stars")
	await userEvent.keyboard("{ArrowRight}")
	await until(() => root.querySelector('[aria-label="4 stars"]')?.getAttribute("aria-checked") === "true", "arrow moves the rating")
	root.querySelector<HTMLButtonElement>('button[role="checkbox"]')!.click()
	await until(() => root.querySelector('[role="alert"]') === null, "the summary goes once every field passes")

	submit.click()
	const output = await find(root, "output")
	await until(() => output.textContent !== "", "RequestedSubmit")
	expect(JSON.parse(output.textContent!)).toEqual({
		source: "Web form",
		title: "Export drops the last row",
		email: "ana@acme.test",
		size: "s",
		urgency: 4,
		consent: true,
	})
	await until(() => root.querySelector('[data-form-state="submitting"]') !== null, "busy while pending")
	expect(submit.getAttribute("aria-disabled")).toBe("true")
	root.querySelector<HTMLButtonElement>("#accept")!.click()
	await until(() => root.querySelector('[data-form-state="submitted"]') !== null, "the thank-you panel")
	expect(root.textContent).toContain("Thanks, we're on it.")
	root.querySelector<HTMLButtonElement>('[data-action="submit-another"]')!.click()
	await until(() => root.querySelector('[data-form-state="open"]') !== null, "a fresh form")
	expect(root.querySelector<HTMLInputElement>('input[name="title"]')!.value).toBe("")
})

it("says nothing when Tab passes an empty required field", async () => {
	const mounted = mount(Host, {}, { height: 1400 })
	dispose = mounted.dispose
	const root = mounted.root
	const title = await find<HTMLInputElement>(root, 'input[name="title"]')
	title.focus()
	await userEvent.tab()
	await userEvent.tab()
	expect(document.activeElement).not.toBe(title)
	expect(title.getAttribute("aria-invalid")).toBeNull()
	expect(root.textContent).not.toContain("Summary is required.")
})
