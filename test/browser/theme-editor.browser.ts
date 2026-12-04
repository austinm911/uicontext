import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { color } from "../../src/tokens.stylex.ts"
import { ThemeEditor } from "../../www/src/theme-editor/ThemeEditor.ts"
import { find, mount, until } from "./harness.ts"

// The theme editor by real input: keys on a slider change the variables on each stage and nothing
// inside it, a preset lands in the address, and a pale accent fails contrast until its fix is pressed.

const mounted: Array<{ dispose: () => Promise<void> }> = []
afterEach(async () => {
	for (const m of mounted.splice(0)) await m.dispose()
	history.replaceState(history.state, "", location.pathname)
	localStorage.removeItem("uicontext-theme")
})

const property = (variable: string) => /var\((--[^,)\s]+)/u.exec(variable)?.[1] ?? variable
const button = (root: ParentNode, name: string) =>
	[...root.querySelectorAll("button")].find((b) => b.textContent?.trim() === name || b.getAttribute("aria-label") === name)

it("moves CSS variables on the stages, never the screens inside them", async () => {
	localStorage.removeItem("uicontext-theme")
	const m = mount(ThemeEditor, {}, { width: 1200, height: 800 })
	mounted.push(m)
	const stage = await find(m.root, '[data-theme-stage="light"]')
	await find(stage, "[aria-label=\"Data grid\"]")
	const line = property(color.line)
	const before = stage.style.getPropertyValue(line)
	expect(before).toBe("light-dark(#ececef, #232327)")
	// let the charts measure their width first
	await new Promise<void>((resolve) => {
		let timer = setTimeout(done, 600)
		const quiet = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(done, 600) })
		quiet.observe(stage, { subtree: true, childList: true, attributes: true, characterData: true })
		function done() { quiet.disconnect(); resolve() }
	})
	const changed: Array<string> = []
	new MutationObserver((records) => { for (const r of records) if (r.target !== stage) changed.push(`${r.type} ${(r.target as Element).tagName ?? "#text"} ${r.attributeName ?? ""} ${(r.target as Element).className?.toString().slice(0, 40) ?? ""}`) })
		.observe(stage, { subtree: true, childList: true, attributes: true, characterData: true })
	await find(m.root, 'input[type="range"]')
	const slider = [...m.root.querySelectorAll<HTMLInputElement>('input[type="range"]')].find((el) => {
		const by = el.getAttribute("aria-labelledby")
		return (el.getAttribute("aria-label") ?? (by === null ? "" : document.getElementById(by)?.textContent)) === "Border strength"
	})!
	slider.focus()
	await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}")
	await until(() => slider.value === "130", "the slider to move")
	await until(() => stage.style.getPropertyValue(line) !== before, "the stage's line color to change")
	expect(changed).toEqual([])
	expect(m.root.querySelector<HTMLElement>('[data-theme-stage="dark"]')!.style.getPropertyValue(line)).toBe(stage.style.getPropertyValue(line))
	await until(() => location.search.includes("-130--"), "the share code in the address")
})

it("applies a preset, saves it in the address, and undoes it", async () => {
	const m = mount(ThemeEditor, {}, { width: 1200, height: 800 })
	mounted.push(m)
	await find(m.root, '[data-theme-stage="light"]')
	const warm = button(m.root, "Warm")!
	await userEvent.click(warm)
	await until(() => warm.getAttribute("aria-pressed") === "true", "Warm to be picked")
	await until(() => new URLSearchParams(location.search).get("theme")?.startsWith("2-sand-b4492a") === true, "the link to carry Warm")
	expect(m.root.textContent).toContain("Warm applied. Undo to go back.")
	await userEvent.click(button(m.root, "Undo")!)
	await until(() => button(m.root, "Neutral")!.getAttribute("aria-pressed") === "true", "Neutral to come back")
	await until(() => !location.search.includes("theme="), "the default to leave the address clean")
	// the keyboard redoes and undoes it again, with Ctrl or Cmd
	await userEvent.keyboard("{Control>}{Shift>}z{/Shift}{/Control}")
	await until(() => warm.getAttribute("aria-pressed") === "true", "Ctrl+Shift+Z to redo Warm")
	await userEvent.keyboard("{Meta>}z{/Meta}")
	await until(() => button(m.root, "Neutral")!.getAttribute("aria-pressed") === "true", "Cmd+Z to undo it")
	// while typing, the keys belong to the text field
	await userEvent.click(warm)
	await until(() => warm.getAttribute("aria-pressed") === "true", "Warm again")
	await userEvent.click([...m.root.querySelectorAll("button")].find((b) => b.getAttribute("aria-label")?.startsWith("Light: #"))!)
	const hex = await find<HTMLInputElement>(m.root, '#picker-accent input[aria-label="Hex"]')
	hex.focus()
	await userEvent.keyboard("{Control>}z{/Control}")
	await new Promise((resolve) => setTimeout(resolve, 200))
	expect(warm.getAttribute("aria-pressed")).toBe("true")
})

it("fails a pale accent and fixes it with one press", async () => {
	const m = mount(ThemeEditor, {}, { width: 1200, height: 800 })
	mounted.push(m)
	await find(m.root, '[data-theme-stage="light"]')
	await userEvent.click([...m.root.querySelectorAll("button")].find((b) => b.getAttribute("aria-label")?.startsWith("Light: #"))!)
	const hex = await find<HTMLInputElement>(m.root, '#picker-accent input[aria-label="Hex"]')
	await userEvent.clear(hex)
	await userEvent.type(hex, "facc15{Enter}")
	const summary = await find(m.root, 'section[aria-label="Contrast"] p[role="status"]')
	await until(() => /of 28 checks fail/u.test(summary.textContent ?? ""), "the pale accent to fail")
	const fix = [...m.root.querySelectorAll<HTMLButtonElement>('section[aria-label="Contrast"] li button')][0]!
	expect(fix.getAttribute("aria-label")).toMatch(/^Use #[0-9a-f]{6} for the accent/u)
	await userEvent.click(fix)
	await until(() => /All 28 checks pass/u.test(summary.textContent ?? ""), "the fix to pass every check")
	await until(() => document.activeElement === summary, "focus to land on the summary")
})
