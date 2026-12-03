import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { InviteByEmail } from "../../www/src/examples/tag-input/emails.ts"
import { IssueLabels } from "../../www/src/examples/tag-input/demo.ts"
import { IssuePages } from "../../www/src/examples/pagination/demo.ts"
import { VerifyEmail } from "../../www/src/examples/one-time-code/demo.ts"
import { NotificationGroups } from "../../www/src/examples/accordion/multiple.ts"
import { find, mount, until } from "./harness.ts"

// The basics by real input: keys, clicks and the clipboard, asserting what the page then shows.

const mounted: Array<{ dispose: () => Promise<void> }> = []
afterEach(async () => {
	for (const m of mounted.splice(0)) await m.dispose()
})

/** Copies `text` with a real copy from a scratch field, then gives focus back to `target`. */
const copy = async (text: string, target: HTMLElement) => {
	const scratch = document.createElement("textarea")
	scratch.value = text
	document.body.append(scratch)
	scratch.select()
	await userEvent.copy()
	scratch.remove()
	await userEvent.click(target)
}

const tagsOf = (root: HTMLElement) => [...root.querySelectorAll("[title]")].map((e) => e.textContent)

it("adds tags with Enter and a comma, refuses a duplicate, and removes the last with Backspace", async () => {
	const m = mount(IssueLabels, {}, { width: 480 })
	mounted.push(m)
	const input = await find<HTMLInputElement>(m.root, "[role=combobox]")
	expect(tagsOf(m.root)).toEqual(["bug", "checkout"])
	await userEvent.click(input)
	await userEvent.keyboard("onboarding{Enter}")
	await until(() => tagsOf(m.root).includes("onboarding"), "Enter adds the typed tag")
	await userEvent.keyboard("docs,")
	await until(() => tagsOf(m.root).includes("docs"), "a comma adds the tag")
	expect(input.value).toBe("")
	await userEvent.keyboard("BUG{Enter}")
	// on failure, say what the field held, so a failure on a busy machine explains itself
	await until(() => m.root.querySelector("[role=alert]")?.textContent === "“BUG” is already added.", "a duplicate is refused").catch((error: unknown) => {
		const alert = m.root.querySelector("[role=alert]")?.textContent ?? "(none)"
		throw new Error(`${String(error)}; alert: ${alert}; tags: ${tagsOf(m.root).join(", ")}; text: "${input.value}"; options: ${[...document.querySelectorAll("[role=option]")].map((o) => o.textContent).join(" | ")}`)
	})
	await userEvent.clear(input)
	await userEvent.keyboard("{Backspace}")
	await until(() => !tagsOf(m.root).includes("docs"), "Backspace removes the last tag")
})

it("adds a pasted list of addresses and says which one isn't an address", async () => {
	const m = mount(InviteByEmail, {}, { width: 480 })
	mounted.push(m)
	const input = await find<HTMLInputElement>(m.root, "[role=combobox]")
	await copy("sam@northwind.example, not-an-email", input)
	await userEvent.paste()
	await until(() => tagsOf(m.root).includes("sam@northwind.example"), "the address is added")
	expect(m.root.querySelector("[role=alert]")?.textContent).toBe("“not-an-email” isn't an email address.")
	expect(input.value).toBe("")
	expect([...m.root.querySelectorAll("button")].some((b) => b.textContent === "Send 2 invites")).toBe(true)
})

it("pages through 1,284 issues and keeps the first row when the page size changes", async () => {
	const m = mount(IssuePages, {}, { width: 900 })
	mounted.push(m)
	const range = await find(m.root, "nav [role=status]")
	expect(range.textContent).toBe("1–5 of 1,284 issues")
	await userEvent.click(m.root.querySelector<HTMLButtonElement>("[aria-label='Page 257']")!)
	await until(() => range.textContent === "1,281–1,284 of 1,284 issues", "the last page")
	expect(m.root.querySelector<HTMLButtonElement>("[aria-label='Next page']")?.disabled).toBe(true)
	await userEvent.selectOptions(m.root.querySelector("select")!, "20")
	await until(() => m.root.querySelector("[aria-current=page]")?.textContent === "65", "page 65 of 20 rows")
	expect(range.textContent).toBe("1,281–1,284 of 1,284 issues")
})

it("fills every box from a pasted code and checks it", async () => {
	const m = mount(VerifyEmail, {}, { width: 480 })
	mounted.push(m)
	const first = await find<HTMLInputElement>(m.root, "[role=group] input")
	await userEvent.click(first)
	await userEvent.keyboard("12{Backspace}")
	const boxes = () => [...m.root.querySelectorAll<HTMLInputElement>("[role=group] input")].slice(0, 6).map((i) => i.value).join("")
	await until(() => boxes() === "1", "Backspace removes the last digit")
	await userEvent.keyboard("{Backspace}")
	await copy("424 242", first)
	await userEvent.paste()
	await until(() => boxes() === "424242", "the pasted code fills the boxes")
	await until(() => m.root.textContent?.includes("Email verified.") === true, "the right code verifies")
})

it("opens several accordion sections and keeps a disabled one shut", async () => {
	const m = mount(NotificationGroups, {}, { width: 480 })
	mounted.push(m)
	const triggers = () => [...m.root.querySelectorAll<HTMLButtonElement>("button[aria-expanded]")]
	await until(() => triggers().length === 3, "three sections")
	expect(triggers().map((t) => t.getAttribute("aria-expanded"))).toEqual(["true", "true", "false"])
	await userEvent.click(triggers()[0]!)
	await until(() => triggers()[0]?.getAttribute("aria-expanded") === "false", "Issues closes")
	expect(triggers()[1]?.getAttribute("aria-expanded")).toBe("true")
	expect(triggers()[2]?.disabled).toBe(true)
})
