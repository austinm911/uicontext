import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { expect, it } from "vitest"
import { page, userEvent } from "vitest/browser"
import { BlockMode, BlockTabs } from "../../www/src/BlockTabs.ts"
import { mount } from "./harness.ts"

const Message = UiSchema.TaggedEnum({ Selected: { mode: BlockMode }, Incremented: {} })
const Example = Html.component({
	name: "BlockTabsExample",
	model: Schema.Struct({ mode: BlockMode, clicks: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ mode: "Preview", clicks: 0 }),
	update: {
		Selected: ($, { mode }) => $.evolve({ mode }),
		Incremented: ($) => $.evolve({ clicks: $.model.clicks + 1 }),
	},
	view: (h, model) =>
		BlockTabs(h, {
			mode: model.mode,
			select: (mode) => Message.Selected({ mode }),
			actions: h.a.attr("href", "#full").children("Full preview"),
			preview: h.button.on("click", Message.Incremented()).children(`Clicks: ${model.clicks}`),
			source: () => h.code.children("Example source"),
		}),
})

it("switches panels by keyboard while preserving the live preview element", async () => {
	const { dispose } = mount(Example, {})
	try {
		const list = page.getByRole("tablist", { name: "Block view" })
		const preview = list.getByRole("tab", { name: "Preview" })
		const code = list.getByRole("tab", { name: "Code" })
		const previewPanel = page.getByRole("tabpanel", { name: "Preview" })
		const codePanel = page.getByRole("tabpanel", { name: "Code" })
		await expect.element(preview).toHaveAttribute("aria-selected", "true")
		await expect.element(previewPanel).toBeVisible()
		await expect.element(codePanel).not.toBeInTheDocument()
		await previewPanel.getByRole("button", { name: "Clicks: 0" }).click()
		const counter = previewPanel.getByRole("button", { name: "Clicks: 1" })
		await expect.element(counter).toBeVisible()
		const original = counter.element()

		const previewButton = preview.element() as HTMLButtonElement
		previewButton.focus()
		await userEvent.keyboard("{ArrowRight}")
		await expect.element(code).toHaveFocus()
		await expect.element(preview).toHaveAttribute("aria-selected", "true")
		await userEvent.keyboard("{Enter}")
		await expect.element(code).toHaveAttribute("aria-selected", "true")
		await expect.element(codePanel).toHaveTextContent("Example source")
		await expect.element(code).toHaveAttribute("aria-controls", codePanel.element().id)
		await expect.element(previewPanel).not.toBeInTheDocument()
		expect(original.isConnected).toBe(true)
		expect(original.closest('[role="tabpanel"]')?.hasAttribute("inert")).toBe(true)

		await userEvent.keyboard("{Home}")
		await expect.element(preview).toHaveFocus()
		await userEvent.keyboard(" ")
		await expect.element(preview).toHaveAttribute("aria-selected", "true")
		await expect.element(counter).toBeVisible()
		expect(counter.element()).toBe(original)
	} finally {
		await dispose()
	}
})
