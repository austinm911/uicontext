import assert from "node:assert/strict"

const rgb = (hex) => `rgb(${[1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)).join(", ")})`

export async function run({ page }) {
	const card = page.getByTestId("card")
	await card.waitFor()
	const style = (locator, ...properties) =>
		locator.evaluate((node, properties) => {
			const computed = getComputedStyle(node)
			return Object.fromEntries(properties.map((p) => [p, computed.getPropertyValue(p)]))
		}, properties)

	// the pieces are styled: StyleX's rules load, and sit above Tailwind's preflight
	const save = await style(page.getByTestId("plain"), "height", "background-color", "border-top-left-radius", "padding-inline-start")
	assert.equal(save.height, "32px", "the button takes its height from density")
	assert.equal(save["border-top-left-radius"], "8px")
	assert.equal(save["padding-inline-start"], "12px")
	assert.equal(save["background-color"], rgb("#18181b"), "preflight's transparent button background loses to the accent")
	const badge = await style(page.getByTestId("badge"), "padding-inline-start", "border-top-left-radius")
	assert.notEqual(badge["padding-inline-start"], "0px")
	const track = await style(page.getByRole("switch", { name: "Notify" }), "background-color", "width")
	assert.notEqual(track["background-color"], "rgba(0, 0, 0, 0)")
	assert.notEqual(track.width, "0px")

	// the Tailwind theme reads the active UiContext theme
	const before = await style(card, "background-color", "color", "border-top-left-radius", "height", "transition-duration", "box-shadow")
	assert.deepEqual(
		{ ...before, "box-shadow": before["box-shadow"] !== "none" },
		{ "background-color": rgb("#ffffff"), color: rgb("#5c5c66"), "border-top-left-radius": "8px", height: "32px", "transition-duration": "0.15s", "box-shadow": true },
	)
	assert.equal((await style(page.getByTestId("nested"), "background-color"))["background-color"], rgb("#fffdf5"), "a nested theme's surface")

	await page.getByRole("button", { name: "parchment" }).click()
	// duration-base fades the change in, so wait for where it lands
	await page.waitForFunction((value) => getComputedStyle(document.querySelector("[data-testid=card]")).backgroundColor === value, rgb("#fcf9f3"))

	await page.getByRole("button", { name: "ink" }).click()
	await page.waitForFunction(() => getComputedStyle(document.querySelector("[data-testid=card]")).backgroundColor === "rgb(10, 10, 10)")
	assert.equal((await style(page.getByTestId("nested"), "background-color"))["background-color"], rgb("#fffdf5"), "the nested theme keeps its own surface")
	await page.getByRole("button", { name: "default" }).click()
	await page.waitForFunction(() => getComputedStyle(document.querySelector("[data-testid=card]")).backgroundColor === "rgb(255, 255, 255)")

	// a utility on a UiContext element beats the component's own padding, with no !important
	const padded = await style(page.getByTestId("padded"), "padding-inline-start", "padding-inline-end", "height")
	assert.deepEqual(padded, { "padding-inline-start": "40px", "padding-inline-end": "40px", height: "32px" })
	const utility = await page.evaluate(() => {
		const walk = (rules) => [...rules].flatMap((rule) => (rule.selectorText === ".px-10" ? [rule] : rule.cssRules ? walk(rule.cssRules) : []))
		const [rule] = [...document.styleSheets].flatMap((sheet) => walk(sheet.cssRules))
		return { layer: rule?.parentRule?.name, priority: rule?.style.getPropertyPriority("padding-inline") }
	})
	assert.deepEqual(utility, { layer: "utilities", priority: "" }, "px-10 is a plain rule in Tailwind's utilities layer")

	await page.getByRole("switch", { name: "Notify" }).click()
	assert.equal(await page.getByRole("switch", { name: "Notify" }).getAttribute("aria-checked"), "false")

	return {
		journeys: [
			{ name: "installed pieces render styled above Tailwind's preflight", passed: true },
			{ name: "bg-surface and the theme's other classes follow theme switches and nested themes", passed: true },
			{ name: "a Tailwind utility overrides a button's padding without !important", passed: true },
		],
	}
}
