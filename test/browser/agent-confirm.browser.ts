import { Html } from "@effect/ui/html"
import { Effect, Layer, Schema } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { AgentConfirm, AgentConfirmQueue, make } from "../../src/agent/AgentConfirm.ts"
import type { Step } from "../../src/agent/AgentPage.ts"
import { find, mount, until } from "./harness.ts"

// AgentConfirm in a real browser: the modal takes focus on Deny, keeps it inside while open, and
// gives it back to where the person was when it closes.

const Page = Html.component({ name: "Page", model: Schema.Struct({}), message: Schema.Never }).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		h.div.children(h.input.attrs({ type: "text", id: "typing", "aria-label": "Typing here" }), AgentConfirm(h, {})),
})

const step = (overrides: Partial<Step> = {}): Step => ({
	id: "bin",
	component: "Bin",
	label: "Trash",
	action: "ClickedEmpty",
	description: "Delete everything in the trash, for good",
	input: undefined,
	consequential: true,
	target: { items: 4 },
	reversible: false,
	...overrides,
})

let dispose = async () => {}
afterEach(() => dispose())

const setup = async () => {
	const { queue, policy } = await Effect.runPromise(make())
	const mounted = mount(Page, {}, { layer: Layer.succeed(AgentConfirmQueue, queue) as Layer.Layer<never> })
	dispose = mounted.dispose
	const dialog = await find<HTMLElement>(mounted.root, '[role="alertdialog"]')
	const typing = await find<HTMLInputElement>(mounted.root, "#typing")
	typing.focus()
	const ask = (s: Step) => Effect.runPromise(policy.decide(s))
	/** asks, once the dialog is listening: until its subscription attaches, a step is refused at once */
	const held = async (s: Step) => {
		for (let i = 0; i < 200; i++) {
			const answer = ask(s)
			const early = await Promise.race([answer, sleep(30).then(() => "waiting")])
			if (early === "waiting") return { answer }
			await sleep(30)
		}
		throw new Error("The dialog never listened.")
	}
	return { dialog, typing, ask, held, queue }
}

const sleep = (ms: number) =>
	new Promise<void>((resolve) => {
		setTimeout(resolve, ms)
	})

const focusedText = () => (document.activeElement as HTMLElement | null)?.textContent ?? ""

describe("AgentConfirm in the browser", () => {
	it("lets a person inspect a long target before deciding", async () => {
		const { dialog, held } = await setup()
		const target = `${"x".repeat(240)}<final value>`
		const { answer } = await held(step({ target }))
		await until(() => (dialog.closest(":popover-open") !== null) && focusedText() === "Deny", "the dialog opens with Deny focused")
		const details = await find<HTMLDetailsElement>(dialog, "details")
		const full = await find(details, "pre")
		expect(details.open).toBe(false)
		expect(full.checkVisibility()).toBe(false)
		await userEvent.click(await find(details, "summary"))
		await until(() => details.open && full.checkVisibility(), "the full target is visible")
		expect(full.textContent).toBe(target)
		await userEvent.keyboard("{Escape}")
		expect(await answer).toBe("refuse")
	})

	it("opens as a modal with Deny focused, traps Tab inside, and Escape denies and gives focus back", async () => {
		const { dialog, typing, held } = await setup()
		const { answer } = await held(step())
		await until(() => (dialog.closest(":popover-open") !== null), "the dialog opens")
		expect((dialog.closest(":popover-open") !== null)).toBe(true)
		await until(() => focusedText() === "Deny", "Deny has focus first")
		expect(dialog.getAttribute("aria-labelledby")).toBe("agent-confirm-title")
		expect(document.getElementById("agent-confirm-title")?.textContent).toBe("Delete everything in the trash, for good")
		// Tab goes to Allow, and the page behind can't take focus
		await userEvent.keyboard("{Tab}")
		expect(focusedText()).toBe("Allow")
		await userEvent.keyboard("{Shift>}{Tab}{/Shift}")
		expect(focusedText()).toBe("Deny")
		await userEvent.keyboard("{Escape}")
		expect(await answer).toBe("refuse")
		await until(() => !(dialog.closest(":popover-open") !== null), "Escape closes it")
		await until(() => document.activeElement === typing, "focus goes back to where the person was typing")
	})

	it("counts down the time left, and says when a step can't be undone", async () => {
		const { dialog, held } = await setup()
		const { answer } = await held(step())
		await until(() => (dialog.closest(":popover-open") !== null), "the dialog opens")
		await until(() => /Denied in [12]:\d\d without an answer/.test(dialog.textContent ?? ""), "the time left shows")
		const first = /Denied in (\d:\d\d)/.exec(dialog.textContent ?? "")![1]
		await until(() => /Denied in (\d:\d\d)/.exec(dialog.textContent ?? "")?.[1] !== first, "it ticks")
		expect(dialog.textContent).toContain("On Trash. It can't be undone.")
		await userEvent.keyboard("{Escape}")
		expect(await answer).toBe("refuse")
	})

	it("for a reversible step, offers the checkbox but still focuses Deny; Allow with it ticked remembers", async () => {
		const { dialog, typing, ask, held, queue } = await setup()
		const hide = step({ action: "ClickedHide", description: "Hide the trash", reversible: true })
		const { answer } = await held(hide)
		await until(() => (dialog.closest(":popover-open") !== null), "the dialog opens")
		await until(() => focusedText() === "Deny", "Deny has focus first")
		const box = await find<HTMLInputElement>(dialog, 'input[type="checkbox"]')
		// Shift+Tab from Deny reaches the checkbox, which Space ticks
		await userEvent.keyboard("{Shift>}{Tab}{/Shift}")
		expect(document.activeElement).toBe(box)
		await userEvent.keyboard(" ")
		await until(() => box.checked, "Space ticks it")
		await userEvent.keyboard("{Tab}{Tab}{Enter}")
		expect(await answer).toBe("allow")
		expect(queue.remembered()).toEqual(["Bin.ClickedHide"])
		await until(() => !(dialog.closest(":popover-open") !== null), "Allow closes it")
		await until(() => document.activeElement === typing, "focus goes back")
		// asked again, it's allowed without the dialog
		expect(await ask(hide)).toBe("allow")
		expect((dialog.closest(":popover-open") !== null)).toBe(false)
	})
})
