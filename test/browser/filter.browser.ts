import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { Outcome } from "../../src/domain/Outcome.ts"
import { emptyFilter, FilterBar, type Filter } from "../../src/kit/Filter.ts"
import { find, mount, until } from "./harness.ts"

const Message = UiSchema.TaggedEnum({
	Saved: { label: Schema.String, request: Schema.optional(Schema.String) },
	Resolved: { refused: Schema.NullOr(Schema.String) },
})
const filter: Filter = { match: "all", conditions: [{ key: "name", op: "contains", value: "Q4" }] }
const Host = Html.component({
	name: "FilterHost",
	props: Schema.Struct({ trackSave: Schema.Boolean }),
	model: Schema.Struct({ saved: Schema.String, request: Schema.NullOr(Schema.String), outcome: Schema.NullOr(Outcome) }),
	message: Message,
}).make({
	init: () => ({ saved: "", request: null, outcome: null }),
	update: {
		Saved: ($, { label, request }) => $.evolve({ saved: label, request: request ?? null }),
		Resolved: ($, { refused }) =>
			$.model.request === null ? $.model : $.evolve({ outcome: refused === null ? { _tag: "Accepted", request: $.model.request } : { _tag: "Refused", request: $.model.request, reason: refused } }),
	},
	view: (h, model) =>
		h.div.children(
			FilterBar(h, {
				props: {
					label: "Projects",
					properties: [{ key: "name", label: "Name", kind: "text" }],
					filter,
					views: [
						{ id: "all", label: "All projects", filter: emptyFilter, shared: true },
						model.outcome?._tag === "Accepted" ? { id: "saved", label: model.saved, filter } : null,
					].filter((view) => view !== null),
					view: model.outcome?._tag === "Accepted" ? "saved" : "all",
					outcome: h.props.trackSave ? model.outcome : undefined,
				},
				onEmit: {
					ChangedFilter: () => undefined,
					SelectedView: () => undefined,
					RequestedSaveView: ({ label, request }) => Message.Saved({ label, request }),
					RequestedDeleteView: () => undefined,
				},
			}),
			h.output.attrs({ "data-request": model.request ?? undefined }).children(model.saved),
			h.button.attrs({ type: "button", id: "refuse" }).on("click", Message.Resolved({ refused: "That view already exists." })),
			h.button.attrs({ type: "button", id: "accept" }).on("click", Message.Resolved({ refused: null })),
		),
})

let dispose = async () => {}
afterEach(() => dispose())

it.each(["button", "Enter"])("submits a saved filter view using %s and closes its native popover", async (method) => {
	const mounted = mount(Host, { trackSave: false })
	dispose = mounted.dispose
	const popover = await find(mounted.root, '[aria-label="Save as a new view"]')
	const trigger = await find(mounted.root, `button[popovertarget="${CSS.escape(popover.id)}"]`)
	const input = await find<HTMLInputElement>(popover, 'input[aria-label="View name"]')
	await userEvent.click(trigger)
	await until(() => popover.matches(":popover-open"), "Save as view is open")
	await userEvent.fill(input, "Quarterly projects")
	if (method === "button") {
		await userEvent.click(await find(popover, 'button[type="submit"]'))
	} else {
		await userEvent.keyboard("{Enter}")
	}
	await until(() => mounted.root.querySelector("output")?.textContent === "Quarterly projects", "the host receives it")
	await until(() => !popover.matches(":popover-open"), "Save as view is closed")
	expect(document.activeElement).toBe(trigger)
})

it("keeps a refused draft open and closes only when the retry succeeds", async () => {
	const mounted = mount(Host, { trackSave: true })
	dispose = mounted.dispose
	const popover = await find(mounted.root, '[aria-label="Save as a new view"]')
	const trigger = await find(mounted.root, `button[popovertarget="${CSS.escape(popover.id)}"]`)
	const input = await find<HTMLInputElement>(popover, 'input[aria-label="View name"]')
	const save = await find(popover, 'button[type="submit"]')
	const output = await find(mounted.root, "output")
	expect(mounted.root.textContent).toContain("Save for everyone")
	await userEvent.click(trigger)
	await userEvent.fill(input, "Quarterly projects")
	await userEvent.click(save)
	await until(() => output.dataset["request"] !== undefined, "the host receives a correlated request")
	const first = output.dataset["request"]
	expect(popover.matches(":popover-open")).toBe(true)
	expect(save.getAttribute("aria-disabled")).toBe("true")
	;(await find(mounted.root, "#refuse")).click()
	await until(() => popover.querySelector('[role="alert"]')?.textContent === "That view already exists.", "refusal is shown")
	expect(popover.matches(":popover-open")).toBe(true)
	expect(input.value).toBe("Quarterly projects")
	await userEvent.fill(input, "Quarterly projects 2026")
	await userEvent.keyboard("{Enter}")
	await until(() => output.textContent === "Quarterly projects 2026", "the user can submit the corrected draft")
	expect(output.dataset["request"]).not.toBe(first)
	expect(popover.matches(":popover-open")).toBe(true)
	;(await find(mounted.root, "#accept")).click()
	await until(() => !popover.matches(":popover-open"), "success closes the popover")
	expect(mounted.root.textContent).not.toContain("Save for everyone")
	expect(trigger.isConnected).toBe(true)
	expect(popover.isConnected).toBe(true)
	expect(document.activeElement).toBe(trigger)
	await userEvent.click(trigger)
	expect(input.value).toBe("")
})
