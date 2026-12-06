import { Layer } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { Whiteboard } from "../../../src/templates/whiteboard/App.ts"
import { SampleLatency, SampleOutage } from "../../../src/templates/shared/sample.ts"
import { mount, until } from "../harness.ts"

// The whiteboard when its server doesn't answer: it says so, with Try again, instead of loading forever.

let dispose = async () => {}
afterEach(() => dispose())

describe("whiteboard template", () => {
	it("says so when the board can't load", async () => {
		const mounted = mount(Whiteboard, {}, { width: 1280, height: 800, layer: Layer.mergeAll(Layer.succeed(SampleLatency, 0), Layer.succeed(SampleOutage, true)) })
		dispose = mounted.dispose
		const alerts = () => [...mounted.root.querySelectorAll('[role="alert"]')].map((a) => a.textContent ?? "")
		await until(() => alerts().some((a) => a.includes("Couldn’t load this board.")), "the failure shows")
		const retry = [...mounted.root.querySelectorAll<HTMLButtonElement>('[role="alert"] button')].find((b) => b.textContent === "Try again")
		expect(retry).toBeDefined()
		await userEvent.click(retry!)
		await until(() => alerts().some((a) => a.includes("Couldn’t load this board.")), "it fails again, and says so again")
	})
})
