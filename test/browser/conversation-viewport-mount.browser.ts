import { Mount, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { expect, it } from "vitest"
import { page, userEvent } from "vitest/browser"
import { Composer } from "../../src/kit/Composer.ts"
import { AttachConversationViewport } from "../../src/kit/ConversationViewport.ts"
import { sx } from "../../src/Sx.ts"
import { scheme } from "../../src/themes.stylex.ts"
import { mount, until } from "./harness.ts"

const Message = UiSchema.TaggedEnum({
	Grew: {},
	ChangedScroll: { following: Schema.Boolean, canJump: Schema.Boolean },
	Jumped: {},
})

const Host = Html.component({
	name: "ExistingConversationViewport",
	props: Schema.Struct({ appearance: Schema.Literals(["light", "dark"]) }),
	model: Schema.Struct({ rows: Schema.Number, following: Schema.Boolean, canJump: Schema.Boolean, jump: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ rows: 0, following: false, canJump: false, jump: 7 }),
	update: {
		Grew: ($) => $.evolve({ rows: (rows) => rows + 12 }),
		ChangedScroll: ($, { following, canJump }) => $.evolve({ following, canJump }),
		Jumped: ($) => $.evolve({ jump: (jump) => jump + 1 }),
	},
	view: (h, model) => h.div.attrs(sx(scheme[h.props.appearance])).children(
		h.div.attrs({ "data-outer": "", style: "height: 410px; overflow-y: auto" }).children(
			h.div.attrs({ style: "height: 90px" }),
			h.div.attrs({ style: "position: relative" }).children(
				h.div.key("viewport").attrs({
					role: "region", "aria-label": "Home", tabindex: "0", "data-following": String(model.following),
					style: "height: 280px; overflow-y: auto",
				}).onMount(
					AttachConversationViewport({ jump: model.jump }).pipe(Mount.map(Message.ChangedScroll)),
				).children(
					h.div.attrs({ style: "display: flow-root" }).children(
						h.h2.children("Today"),
						h.ol.attrs({ "aria-label": "Replies" }).children(
							Array.from({ length: model.rows }, (_, index) =>
								h.li.key(String(index)).attrs({ style: "height: 64px" }).children(`Reply ${index + 1}`),
							),
						),
						Composer(h, { key: "compose", props: { label: "Message your assistant" }, onEmit: () => undefined }),
					),
				),
				model.canJump && h.button.key("jump").attrs({
					type: "button", style: "position: absolute; inset-inline-end: 8px; inset-block-end: 8px",
				}).on("click", Message.Jumped()).children("Jump to latest"),
			),
			h.div.attrs({ style: "height: 210px" }),
		),
		h.button.attrs({ type: "button" }).on("click", Message.Grew()).children("Receive replies"),
	),
})

it.each(["light", "dark"] as const)("attaches to the existing Home scroll region in %s", async (appearance) => {
	const { root, dispose } = mount(Host, { appearance }, { width: 620 })
	try {
		const region = page.getByRole("region", { name: "Home", exact: true })
		await expect.element(region).toBeVisible()
		const viewport = region.element() as HTMLElement
		const jump = page.getByRole("button", { name: "Jump to latest", exact: true })
		const input = page.getByRole("textbox", { name: "Message your assistant", exact: true })
		const receive = page.getByRole("button", { name: "Receive replies", exact: true }).element() as HTMLButtonElement
		const outer = root.querySelector<HTMLElement>("[data-outer]")!
		const remaining = () => viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop
		const following = () => viewport.dataset["following"] === "true"
		outer.scrollTop = 54
		const outerTop = outer.scrollTop
		expect(outerTop).toBeGreaterThan(0)
		expect(remaining()).toBeLessThanOrEqual(2)
		await expect.element(jump).not.toBeInTheDocument()

		receive.click()
		await expect.element(jump).toBeVisible()
		expect(viewport.scrollTop).toBe(0)
		expect(following()).toBe(false)
		expect(remaining()).toBeGreaterThan(200)
		expect(outer.scrollTop).toBe(outerTop)

		viewport.focus({ preventScroll: true })
		await userEvent.keyboard("{End}")
		await until(() => following() && remaining() <= 2, "arriving at the end starts following")
		await expect.element(jump).not.toBeInTheDocument()
		const draft = "Keep this unfinished draft"
		await input.fill(draft)
		const textbox = input.element() as HTMLTextAreaElement
		textbox.setSelectionRange(2, 12, "backward")
		const expectDraft = () => {
			expect(input.element()).toBe(textbox)
			expect(document.activeElement).toBe(textbox)
			expect(textbox.value).toBe(draft)
			expect([textbox.selectionStart, textbox.selectionEnd, textbox.selectionDirection]).toEqual([2, 12, "backward"])
			expect(outer.scrollTop).toBe(outerTop)
		}
		const firstEnd = viewport.scrollTop
		receive.click()
		await until(() => viewport.scrollTop > firstEnd && remaining() <= 2, "passive growth stays at the end")
		expectDraft()

		viewport.scrollTop -= 370
		await expect.element(jump).toBeVisible()
		const readTop = viewport.scrollTop
		const visibleRow = Array.from(viewport.querySelectorAll("li")).find((row) =>
			row.getBoundingClientRect().bottom > viewport.getBoundingClientRect().top,
		)!
		const rowTop = visibleRow.getBoundingClientRect().top
		receive.click()
		await expect.element(region.getByText("Reply 36", { exact: true })).toBeInTheDocument()
		await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
		expect(visibleRow.isConnected).toBe(true)
		expect(visibleRow.getBoundingClientRect().top).toBe(rowTop)
		expect(viewport.scrollTop).toBe(readTop)
		expectDraft()

		const jumpButton = jump.element() as HTMLButtonElement
		jumpButton.focus({ preventScroll: true })
		await userEvent.keyboard("{Enter}")
		await until(() => following() && remaining() <= 2, "Jump to latest returns to the end")
		await expect.element(jump).not.toBeInTheDocument()
		expect(document.activeElement).toBe(viewport)
		expect(region.element()).toBe(viewport)
		expect(outer.scrollTop).toBe(outerTop)
		expect(textbox.value).toBe(draft)
		expect([textbox.selectionStart, textbox.selectionEnd, textbox.selectionDirection]).toEqual([2, 12, "backward"])
	} finally {
		await dispose()
	}
})
