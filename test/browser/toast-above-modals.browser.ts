import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { Dialog } from "../../src/Dialog.ts"
import { Sheet } from "../../src/Sheet.ts"
import { showToast, Toaster, ToastProvider } from "../../src/Toast.ts"
import { find, mount, until } from "./harness.ts"

// A toast posted while a modal dialog or sheet is open shows above it, and its action can be pressed
// without closing the modal first.

const PageMessage = UiSchema.TaggedEnum({
	ClickedOpenDialog: {},
	ClosedDialog: {},
	RequestedOpenSheet: {},
	RequestedCloseSheet: {},
	ClickedSave: {},
})

const Page = Html.component({
	name: "Page",
	props: Schema.Struct({ undone: Schema.Number }),
	model: Schema.Struct({ dialog: Schema.Boolean, sheet: Schema.Boolean }),
	message: PageMessage,
}).make({
	init: () => ({ dialog: false, sheet: false }),
	update: {
		ClickedOpenDialog: ($) => $.evolve({ dialog: true }),
		ClosedDialog: ($) => $.evolve({ dialog: false }),
		RequestedOpenSheet: ($) => $.evolve({ sheet: true }),
		RequestedCloseSheet: ($) => $.evolve({ sheet: false }),
		ClickedSave: ($) => $.send(ToastProvider, showToast({ id: "saved:1", title: "Changes saved", timeout: 0 })),
	},
	view: (h, model) =>
		h.div.children(
			h.button.attr("id", "open-dialog").on("click", PageMessage.ClickedOpenDialog()).children("Open dialog"),
			h.output.children(String(h.props.undone)),
			Dialog(h, {
				open: model.dialog,
				title: "Edit issue",
				hideTitle: true,
				onOpenChange: () => PageMessage.ClosedDialog(),
				children: [h.button.attr("id", "save-in-dialog").on("click", PageMessage.ClickedSave()).children("Save")],
			}),
			Sheet(h, {
				open: model.sheet,
				title: "Filters",
				onOpenChange: (open) => (open ? PageMessage.RequestedOpenSheet() : PageMessage.RequestedCloseSheet()),
				trigger: (sheet) => sheet.trigger(h.button).attr("id", "open-sheet").children("Filters"),
				children: [h.button.attr("id", "save-in-sheet").on("click", PageMessage.ClickedSave()).children("Save")],
			}),
		),
})

const HostMessage = UiSchema.TaggedEnum({ ClickedUndo: {} })

const Host = Html.component({
	name: "Host",
	model: Schema.Struct({ undone: Schema.Number }),
	message: HostMessage,
}).make({
	init: () => ({ undone: 0 }),
	update: { ClickedUndo: ($) => $.evolve({ undone: (n) => n + 1 }) },
	view: (h, model) =>
		Toaster(h, {
			action: () => ({ label: "Undo", message: HostMessage.ClickedUndo() }),
			children: [Page(h, { props: { undone: model.undone } })],
		}),
})

let dispose = async () => {}
afterEach(() => dispose())

/** Whether a press at the middle of `element` lands on it, rather than on something drawn above it. */
const topmostAt = (element: Element) => {
	const box = element.getBoundingClientRect()
	const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
	return hit !== null && element.contains(hit)
}

const expectToastOnTop = async (root: HTMLElement, opener: string, save: string) => {
	await userEvent.click(await find<HTMLButtonElement>(root, opener))
	const saveButton = await find<HTMLButtonElement>(document, save)
	await until(() => saveButton.checkVisibility(), "the modal opens")
	await userEvent.click(saveButton)
	const region = await find<HTMLElement>(document, '[role="region"][aria-label="Notifications"]')
	await until(() => region.textContent?.includes("Changes saved") === true, "the toast shows")
	const toast = region.querySelector<HTMLElement>('[role="dialog"]')!
	await until(() => !toast.hasAttribute("data-starting-style") && toast.getAnimations().length === 0, "past the entry transition")
	expect(topmostAt(toast)).toBe(true)
	const undo = [...region.querySelectorAll("button")].find((b) => b.textContent === "Undo")!
	expect(topmostAt(undo)).toBe(true)
	await userEvent.click(undo)
	await until(() => root.querySelector("output")?.textContent === "1", "the app hears Undo")
	// the modal stays open under it
	expect(saveButton.isConnected && saveButton.checkVisibility()).toBe(true)
}

describe("Toasts above modals", () => {
	it("show above an open dialog, with an action that works", async () => {
		const mounted = mount(Host, {})
		dispose = mounted.dispose
		await expectToastOnTop(mounted.root, "#open-dialog", "#save-in-dialog")
	})

	it("show above an open sheet, with an action that works", async () => {
		const mounted = mount(Host, {})
		dispose = mounted.dispose
		await expectToastOnTop(mounted.root, "#open-sheet", "#save-in-sheet")
	})
})
