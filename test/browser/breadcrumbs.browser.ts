import { afterEach, expect, it } from "vitest"
import { Breadcrumbs } from "../../src/kit/Breadcrumbs.ts"
import { find, mount } from "./harness.ts"

// A long trail folds its middle into one "…" button, which sits snug between its neighbours.

let dispose = async () => {}
afterEach(() => dispose())

it("the folded step is as wide as its button, with no gap before the next step", async () => {
	const mounted = mount(Breadcrumbs, {
		trail: [
			{ id: "eng", label: "Engineering" },
			{ id: "platform", label: "Platform" },
			{ id: "storage", label: "Storage" },
			{ id: "runbooks", label: "Runbooks" },
			{ id: "failover", label: "Regional failover" },
		],
	})
	dispose = mounted.dispose
	const fold = await find<HTMLButtonElement>(mounted.root, "button[aria-label='2 more']")
	const item = fold.closest("li")!
	const last = [...item.children].at(-1)!
	expect(item.getBoundingClientRect().right - last.getBoundingClientRect().right).toBeLessThan(1)
})
