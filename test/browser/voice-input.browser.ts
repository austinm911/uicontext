import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { VoiceInput } from "../../src/chat/VoiceInput.ts"
import { find, mount, until } from "./harness.ts"

// Hold-to-talk by real presses, with a microphone the browser is slow to start: letting go before
// it starts cancels, and the mic it was starting is stopped as soon as it arrives.

const mounted: Array<{ dispose: () => Promise<void> }> = []
const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
afterEach(async () => {
	navigator.mediaDevices.getUserMedia = original
	for (const m of mounted.splice(0)) await m.dispose()
})

const Message = UiSchema.TaggedEnum({ Happened: { what: Schema.String } })
const Host = Html.component({ name: "VoiceHost", model: Schema.Struct({ log: Schema.Array(Schema.String) }), message: Message }).make({
	init: () => ({ log: [] }),
	update: { Happened: ($, { what }) => $.evolve({ log: (l) => [...l, what] }) },
	view: (h, model) => h.div.attrs({ style: "position: relative; height: 56px" }).children(
		VoiceInput(h, {
			props: {},
			onEmit: {
				Started: () => Message.Happened({ what: "started" }),
				Spoke: () => undefined,
				Finished: () => Message.Happened({ what: "finished" }),
				RequestedCancel: () => Message.Happened({ what: "cancelled" }),
			},
		}),
		h.output.children(model.log.join(",")),
	),
})

it("letting go of a held mic before it starts cancels, and stops the mic once it arrives", async () => {
	const streams: Array<MediaStream> = []
	navigator.mediaDevices.getUserMedia = () =>
		new Promise((resolve) => setTimeout(() => {
			const audio = new AudioContext()
			const oscillator = audio.createOscillator()
			const destination = audio.createMediaStreamDestination()
			oscillator.connect(destination)
			oscillator.start()
			streams.push(destination.stream)
			resolve(destination.stream)
		}, 1200))
	const m = mount(Host, {}, { width: 400, height: 80 })
	mounted.push(m)
	const mic = await find<HTMLButtonElement>(m.root, 'button[aria-label="Dictate"]')
	await userEvent.hover(mic)
	mic.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 1, pointerType: "mouse", isPrimary: true }))
	// held past the hold delay, while the mic is still starting
	await new Promise((resolve) => setTimeout(resolve, 600))
	expect(m.root.querySelector('[aria-label="Dictation"]')).not.toBeNull()
	mic.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, button: 0, pointerId: 1, pointerType: "mouse", isPrimary: true }))
	mic.dispatchEvent(new MouseEvent("click", { bubbles: true, button: 0 }))
	await until(() => m.root.querySelector("output")?.textContent === "cancelled", "the press is cancelled")
	expect(m.root.querySelector('[aria-label="Dictation"]')).toBeNull()
	await until(() => streams.length === 1, "the slow mic arrives")
	await until(() => streams[0]!.getTracks().every((t) => t.readyState === "ended"), "and is stopped at once")
	expect(m.root.querySelector("output")?.textContent).toBe("cancelled")
	// the click that ends the press doesn't start a new one
	expect(mic.getAttribute("aria-pressed")).toBe("false")
})
