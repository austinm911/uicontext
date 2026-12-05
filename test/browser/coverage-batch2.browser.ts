import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { CodeBlock } from "../../src/CodeBlock.ts"
import { AppBanners } from "../../www/src/examples/banner/demo.ts"
import { SupportRating } from "../../www/src/examples/rating/demo.ts"
import { find, mount, until } from "./harness.ts"

// Rating, code block and banner by real input: clicks and keys, asserting what the page shows.

const mounted: Array<{ dispose: () => Promise<void> }> = []
afterEach(async () => {
	for (const m of mounted.splice(0)) await m.dispose()
})

const picked = (root: HTMLElement) => root.querySelector<HTMLInputElement>("input[type=radio]:checked")?.value ?? null

it("rates by click and arrow keys, and clears on a second press of the same star", async () => {
	const m = mount(SupportRating, {}, { width: 400 })
	mounted.push(m)
	const four = await find<HTMLInputElement>(m.root, "input[value='4']")
	await userEvent.click(four.parentElement!)
	await until(() => picked(m.root) === "4", "four stars")
	expect(m.root.querySelector("p[role=status]")?.textContent).toBe("Thanks for letting us know.")
	expect(m.root.querySelectorAll("[data-on]")).toHaveLength(4)
	await userEvent.keyboard("{ArrowLeft}")
	await until(() => picked(m.root) === "3", "an arrow gives one star less")
	await userEvent.click(m.root.querySelector<HTMLInputElement>("input[value='3']")!.parentElement!)
	await until(() => picked(m.root) === null, "the picked star again clears it")
	expect(m.root.querySelectorAll("[data-on]")).toHaveLength(0)
})

it("folds a long file and opens it with Show all", async () => {
	const code = Array.from({ length: 30 }, (_, i) => `const line${i + 1} = ${i + 1}`).join("\n")
	const m = mount(CodeBlock, { code, filename: "lines.ts", fold: 8 }, { width: 600 })
	mounted.push(m)
	const button = await find(m.root, "button[aria-expanded]")
	expect(m.root.querySelectorAll("[data-line]")).toHaveLength(8)
	await userEvent.click(button)
	await until(() => m.root.querySelectorAll("[data-line]").length === 30, "every line shows")
	expect(button.getAttribute("aria-expanded")).toBe("true")
	expect(button.textContent).toBe("Show less")
})

it("dismisses news, and runs a banner's action", async () => {
	const m = mount(AppBanners, {}, { width: 700 })
	mounted.push(m)
	await userEvent.click(await find(m.root, "button[aria-label=Dismiss]"))
	await until(() => m.root.querySelectorAll("section").length === 2, "the dismissed banner goes")
	const retry = [...m.root.querySelectorAll("button")].find((b) => b.textContent === "Retry payment")!
	await userEvent.click(retry)
	await until(() => m.root.textContent?.includes("Trying the card again") === true, "the action ran")
})
