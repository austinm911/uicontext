import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { Toaster } from "../../src/Toast.ts"
import { find, mount } from "./harness.ts"

// The toast stack keeps clear of bottom sheets and footers marked `data-toast-avoid`. With nothing
// moving and no toast showing, it does no work: a page with many apps, each with its own stack, stays idle.

const Host = Html.component({ name: "Host", model: Schema.Struct({}), message: Schema.Never }).make({
	init: () => ({}),
	update: ({ model }) => model,
	view: (h) => Toaster(h, { children: [h.footer.attrs({ id: "footer", "data-toast-avoid": "" }).children("Composer footer")] }),
})

let dispose = async () => {}
afterEach(() => dispose())

const framesRequestedOver = async (ms: number) => {
	let count = 0
	const original = window.requestAnimationFrame
	window.requestAnimationFrame = (callback) => {
		count++
		return original.call(window, callback)
	}
	await new Promise((resolve) => setTimeout(resolve, ms))
	window.requestAnimationFrame = original
	return count
}

describe("Toaster at rest", () => {
	it("measures nothing, frame after frame, while nothing changes", async () => {
		const mounted = mount(Host, {})
		dispose = mounted.dispose
		await find(mounted.root, "#footer")
		await new Promise((resolve) => setTimeout(resolve, 200))
		expect(await framesRequestedOver(600)).toBeLessThan(3)
	})
})
