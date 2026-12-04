import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { expect, it } from "vitest"
import { commands, page, userEvent } from "vitest/browser"
import { FlowDiagram, FlowDiagramEvents } from "../../src/kit/FlowDiagram.ts"
import { sx } from "../../src/Sx.ts"
import { scheme } from "../../src/themes.stylex.ts"
import { find, mount, until } from "./harness.ts"

const Message = UiSchema.TaggedEnum({
	Locked: {},
	Event: { event: FlowDiagramEvents },
})
const Host = Html.component({
	name: "CanvasStepControls",
	props: Schema.Struct({ appearance: Schema.Literals(["light", "dark"]), locked: Schema.Boolean }),
	model: Schema.Struct({
		locked: Schema.Boolean,
		selected: Schema.NullOr(Schema.String),
		events: Schema.Array(FlowDiagramEvents),
	}),
	message: Message,
}).make({
	init: ({ props }) => ({ locked: props.locked, selected: null, events: [] }),
	update: {
		Locked: ($) => $.evolve({ locked: true }),
		Event: ($, { event }) => $.evolve({
			selected: event._tag === "RequestedSelect" ? event.step : $.model.selected,
			events: (events) => [...events, event],
		}),
	},
	view: (h, model) =>
		h.div.attrs(sx(scheme[h.props.appearance])).children(
			FlowDiagram(h, {
				props: {
					id: "workflow",
					label: "Directory workflow",
					can: ["add", "move", "remove"],
					selected: model.selected,
					steps: [
						{ id: "trigger", kind: "trigger", number: "1", title: "On demand" },
						{ id: "before", kind: "action", number: "2", title: "Read record" },
						{
							id: "fixed",
							kind: "action",
							number: "3",
							title: "List members",
							app: "Directory",
							picture: { src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Crect width='24' height='24' fill='gray'/%3E%3C/svg%3E" },
							...(model.locked ? { can: [] } : {}),
						},
						{ id: "after", kind: "action", number: "4", title: "Write record" },
					],
				},
				onEmit: (event) => Message.Event({ event }),
			}),
			h.button.attrs({ id: "lock", type: "button" }).on("click", Message.Locked()).children("Lock step"),
			h.output.attrs({ id: "events" }).children(JSON.stringify(model.events)),
			h.output.attrs({ id: "locked" }).children(String(model.locked)),
		),
})

it.each(["light", "dark"] as const)("keeps a protected step selectable and a sibling movable in %s", async (appearance) => {
	const { root, dispose } = mount(Host, { appearance, locked: true }, { height: 750 })
	try {
		const output = await find(root, "#events")
		const read = () => JSON.parse(output.textContent ?? "[]") as ReadonlyArray<typeof FlowDiagramEvents.Type>
		const step = page.getByRole("button", { name: "3. Action · Directory, List members" })
		const stepButton = await find<HTMLButtonElement>(root, 'button[aria-label="3. Action · Directory, List members"]')
		stepButton.focus()
		await userEvent.keyboard("{Enter}")
		await expect.element(step).toHaveAttribute("aria-pressed", "true")
		expect(read()).toEqual([{ _tag: "RequestedSelect", step: "fixed" }])
		expect(root.querySelector('button[aria-label="Move 3. List members"]')).toBeNull()
		expect(root.querySelector('button[aria-label="Actions for 3. List members"]')).toBeNull()
		const row = await find<HTMLLIElement>(root, 'li:has(button[aria-label="3. Action · Directory, List members"])')
		expect(row.draggable).toBe(false)
		const picture = await find<HTMLImageElement>(row, "img")
		await until(() => picture.complete && picture.naturalWidth > 0, "the step picture loaded")
		const target = await find(root, 'li:has(button[aria-label="4. Action, Write record"])')
		const offset = target.getBoundingClientRect().top - row.getBoundingClientRect().top + 8
		await commands.dragBy('li:has(button[aria-label="3. Action · Directory, List members"])', 0, offset)
		// The card's selection overlay normally covers the image. Expose it to exercise a native image drag.
		picture.style.position = "relative"
		picture.style.zIndex = "1"
		const drags: Array<DragEvent> = []
		picture.addEventListener("dragstart", (event) => drags.push(event))
		await commands.dragBy('li:has(button[aria-label="3. Action · Directory, List members"]) img', 0, offset)
		expect(drags.map((event) => [event.isTrusted, event.defaultPrevented])).toEqual([[true, true]])
		expect(read().filter((event) => event._tag === "RequestedMove")).toEqual([])

		const handle = await find<HTMLButtonElement>(root, 'button[aria-label="Move 2. Read record"]')
		handle.focus()
		await userEvent.keyboard("{Enter}")
		await userEvent.keyboard("{ArrowDown}{Enter}")
		await until(() => read().some((event) => event._tag === "RequestedMove"), "the sibling moves by keyboard")
		expect(read().filter((event) => event._tag === "RequestedMove")).toEqual([
			{ _tag: "RequestedMove", path: "root", from: 1, to: 2 },
		])

		const destination = row.getBoundingClientRect()
		const source = handle.getBoundingClientRect()
		const pointerOffset = destination.top + destination.height * 0.6 - (source.top + source.height / 2)
		await commands.dragBy('button[aria-label="Move 2. Read record"]', 0, pointerOffset)
		await until(() => read().filter((event) => event._tag === "RequestedMove").length === 2, "the sibling moves by pointer")
		expect(read().filter((event) => event._tag === "RequestedMove").at(-1)).toEqual(
			{ _tag: "RequestedMove", path: "root", from: 1, to: 2 },
		)
		await page.getByRole("button", { name: "Actions for 4. Write record" }).click()
		await page.getByRole("menuitem", { name: "Delete" }).click()
		// the dialog moves focus to its first button in its first frame, after the browser's own focus
		// on showing it; take it from there once that frame has run (the starting style is gone). Look
		// the confirm button up after that, so a re-render while it opens can't leave a stale element.
		await until(() => {
			const open = document.querySelector("[data-dialog-portal]:popover-open")
			return open !== null && open.querySelector("[data-starting-style]") === null && open.contains(document.activeElement)
		}, "the confirmation has opened, with focus inside")
		const confirm = await find<HTMLButtonElement>(root, '[data-dialog-portal]:popover-open button:last-child')
		expect(confirm.textContent?.trim()).toBe("Delete")
		confirm.focus()
		await until(() => document.activeElement === confirm, "the confirm button has focus")
		await userEvent.keyboard("{Enter}")
		await until(() => read().some((event) => event._tag === "RequestedRemove"), "the sibling can still be removed")
		expect(read().filter((event) => event._tag === "RequestedRemove")).toEqual([{ _tag: "RequestedRemove", step: "after" }])
	} finally {
		await dispose()
	}
})

it.each(["light", "dark"] as const)("blocks an open removal confirmation after a step locks in %s", async (appearance) => {
	const { root, dispose } = mount(Host, { appearance, locked: false })
	try {
		await page.getByRole("button", { name: "Actions for 3. List members" }).click()
		await page.getByRole("menuitem", { name: "Delete" }).click()
		const dialog = page.getByRole("dialog", { name: "Delete “3. List members”?" })
		const confirm = dialog.getByRole("button", { name: "Delete", exact: true })
		await expect.element(confirm).toBeEnabled()
		const button = await find<HTMLButtonElement>(root, "#lock")
		button.click()
		await until(() => root.querySelector("#locked")?.textContent === "true", "the app locks the step")
		await expect.element(confirm).toBeDisabled()
		await userEvent.keyboard("{Enter}")
		expect(root.querySelector("#events")?.textContent).toBe("[]")
		await userEvent.keyboard("{Escape}")
		await until(() => root.querySelector("[data-dialog-portal]:popover-open") === null, "Escape closes the confirmation")
	} finally {
		await dispose()
	}
})
