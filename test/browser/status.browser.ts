import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { expect, it } from "vitest"
import { page, userEvent } from "vitest/browser"
import { ConfirmDialog } from "../../src/kit/Status.ts"
import { mount } from "./harness.ts"

const Message = UiSchema.TaggedEnum({ Opened: {}, Canceled: {}, Confirmed: {} })

const Host = Html.component({
	name: "ConfirmDialogTest",
	model: Schema.Struct({ open: Schema.Boolean, result: Schema.String }),
	message: Message,
}).make({
	init: () => ({ open: false, result: "" }),
	update: {
		Opened: () => ({ open: true, result: "" }),
		Canceled: () => ({ open: false, result: "Canceled" }),
		Confirmed: () => ({ open: false, result: "Confirmed" }),
	},
	view: (h, model) =>
		h.div.children(
			h.button.attrs({ type: "button" }).on("click", Message.Opened()).children("Remove domain"),
			ConfirmDialog(h, {
				open: model.open,
				title: "Remove example.com?",
				description: "People may lose access.",
				confirmLabel: "Remove",
				onCancel: Message.Canceled(),
				onConfirm: Message.Confirmed(),
			}),
			h.output.children(model.result),
		),
})

it("names the dialog with its title and preserves cancellation, focus, and confirm", async () => {
	const { dispose } = mount(Host, {})
	try {
		const opener = page.getByRole("button", { name: "Remove domain" })
		const dialog = page.getByRole("dialog", { name: "Remove example.com?" })
		await opener.click()
		await expect.element(dialog.getByRole("button", { name: "Cancel" })).toBeVisible()
		await userEvent.keyboard("{Escape}")
		await expect.element(page.getByText("Canceled", { exact: true })).toBeVisible()
		await expect.element(opener).toHaveFocus()

		await opener.click()
		await dialog.getByRole("button", { name: "Cancel" }).click()
		await expect.element(page.getByText("Canceled", { exact: true })).toBeVisible()
		await expect.element(opener).toHaveFocus()

		await opener.click()
		await dialog.getByRole("button", { name: "Remove", exact: true }).click()
		await expect.element(page.getByText("Confirmed", { exact: true })).toBeVisible()
	} finally {
		await dispose()
	}
})
