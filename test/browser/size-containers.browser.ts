import { afterEach, expect, it } from "vitest"
import { AuditLog } from "../../src/kit/Audit.ts"
import { WorkflowCanvas } from "../../src/kit/Canvas.ts"
import { find, mount } from "./harness.ts"

// Components that measure themselves with container queries take no width from their content, so in
// a centring flex row they collapsed to a sliver. They fill the row instead.

let dispose = async () => {}
afterEach(() => dispose())

const centred = (root: HTMLElement) => {
	root.style.setProperty("display", "flex")
	root.style.setProperty("justify-content", "center")
}

it("an empty audit log fills a centring row", async () => {
	const mounted = mount(AuditLog, { label: "Audit log", entries: [], emptyTitle: "Nothing recorded yet" }, { width: 800 })
	dispose = mounted.dispose
	centred(mounted.root)
	const log = await find(mounted.root, "section, [aria-label='Audit log']")
	expect(log.getBoundingClientRect().width).toBeGreaterThan(700)
})

it("an empty workflow board fills a centring row", async () => {
	const mounted = mount(WorkflowCanvas, { id: "new", label: "Untitled workflow", steps: [], can: ["add"] }, { width: 800 })
	dispose = mounted.dispose
	centred(mounted.root)
	await find(mounted.root, "button")
	const trigger = [...mounted.root.querySelectorAll("button")].find((b) => b.textContent === "Choose a trigger")!
	// the label sits on one line, not "igg" in a sliver
	expect(trigger.getBoundingClientRect().height).toBeLessThan(48)
	expect((mounted.root.firstElementChild as HTMLElement).getBoundingClientRect().width).toBeGreaterThan(700)
})
