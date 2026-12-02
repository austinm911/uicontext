import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { ChangeScheme, currentScheme, SCHEME_KEY, SchemeChoice, schemeScript } from "../../src/AppTheme.ts"
import { find, mount, until } from "./harness.ts"

// The person's light or dark pick: applied on <html>, kept, restored before paint by the head script,
// and switched without colors fading.

const Message = UiSchema.TaggedEnum({ Picked: { scheme: SchemeChoice } })

const Host = Html.component({
	name: "Host",
	model: Schema.Struct({}),
	message: Message,
}).make({
	init: () => ({}),
	update: { Picked: ($, { scheme }) => $.run(ChangeScheme.make({ scheme }).pipe(Command.asNoop)) },
	view: (h) =>
		h.div.children(
			h.button.attr("id", "dark").on("click", Message.Picked({ scheme: "dark" })).children("Dark"),
			h.button.attr("id", "system").on("click", Message.Picked({ scheme: "system" })).children("System"),
		),
})

let dispose = async () => {}
afterEach(async () => {
	await dispose()
	delete document.documentElement.dataset["scheme"]
	localStorage.removeItem(SCHEME_KEY)
})

describe("Scheme switching", () => {
	it("pins the pick on <html>, keeps it, and lets it go again", async () => {
		const mounted = mount(Host, {})
		dispose = mounted.dispose
		await userEvent.click(await find(mounted.root, "#dark"))
		await until(() => document.documentElement.dataset["scheme"] === "dark", "the page is dark")
		expect(localStorage.getItem(SCHEME_KEY)).toBe("dark")
		expect(currentScheme()).toBe("dark")
		// transitions are held only for the switch
		await until(() => !document.documentElement.hasAttribute("data-scheme-changing"), "the hold ends")
		await userEvent.click(await find(mounted.root, "#system"))
		await until(() => document.documentElement.dataset["scheme"] === undefined, "back to the device's scheme")
		expect(localStorage.getItem(SCHEME_KEY)).toBeNull()
	})

	it("restores a saved pick before anything renders", () => {
		localStorage.setItem(SCHEME_KEY, "light")
		new Function(schemeScript)()
		expect(document.documentElement.dataset["scheme"]).toBe("light")
		localStorage.setItem(SCHEME_KEY, "purple")
		delete document.documentElement.dataset["scheme"]
		new Function(schemeScript)()
		expect(document.documentElement.dataset["scheme"]).toBeUndefined()
	})
})
