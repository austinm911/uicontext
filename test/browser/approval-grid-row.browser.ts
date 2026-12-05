import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { Approval } from "../../src/kit/Approval.ts"
import { find, mount } from "./harness.ts"

// An approval card placed straight into a scrolling grid, as a session timeline lays out its parts:
// a fixed-height `display: grid; overflow: auto` with auto rows and more content than fits.

const Host = Html.component({ name: "Host", model: Schema.Struct({}), message: Schema.Never }).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		h.div.attrs({ style: "display: grid; grid-auto-rows: auto; gap: 12px; height: 300px; overflow: auto" }).children(
			...Array.from({ length: 6 }, (_, i) => h.p.key(`before-${i}`).attrs({ style: "margin: 0; height: 60px" }).children(`Step ${i + 1}`)),
			Approval(h, {
				key: "approval",
				props: {
					id: "move-payments",
					title: "Move 3 issues to Payments",
					tool: "issues.update",
					fields: [
						{ label: "Issues", value: "PAY-412, PAY-415, PAY-418" },
						{ label: "Team", value: "Triage → Payments" },
					],
					digest: "issues.update:PAY-412,415,418",
					actor: { id: "a1", name: "Scout", kind: "agent" },
					choices: [
						{ id: "deny", label: "Deny", dismiss: true },
						{ id: "approve", label: "Approve", primary: true },
					],
					can: ["answer"],
					state: { _tag: "Pending" },
				},
				onEmit: { RequestedChoose: () => undefined },
			}),
			h.p.key("after").attrs({ style: "margin: 0; height: 60px" }).children("After"),
		),
})

let dispose = async () => {}
afterEach(() => dispose())

describe("Approval in a scrolling grid", () => {
	it("keeps its full height as a direct grid row", async () => {
		const mounted = mount(Host, {})
		dispose = mounted.dispose
		const approve = await find(mounted.root, "button")
		const row = [...mounted.root.firstElementChild!.children].find((child) => child.contains(approve)) as HTMLElement
		// the card's own content (title, fields and buttons) is far taller than a couple of pixels
		expect(row.getBoundingClientRect().height).toBeGreaterThan(120)
		expect(row.scrollHeight - row.clientHeight).toBeLessThanOrEqual(1)
	})
})
