import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { CiteChip } from "../../src/kit/Cite.ts"
import { find, mount, until } from "./harness.ts"

// A citation's source card shows on hover and focus, and Escape hides it without moving either.

const Host = Html.component({ name: "CiteHost", model: Schema.Struct({}), message: Schema.Never }).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		h.p.attrs({ style: "padding-top: 160px" }).children(
			"Churn fell a fifth",
			CiteChip(h, { id: "f", label: "1", title: "Q3 retention forecast", source: "Finance", snippet: "Churn fell from 3.1% to 2.4%.", href: "#forecast" }),
			h.button.attrs({ type: "button", id: "after" }).children("After"),
		),
})

let dispose = async () => {}
afterEach(() => dispose())

const cardShown = (root: HTMLElement) => {
	const card = [...root.querySelectorAll<HTMLElement>('[aria-hidden="true"]')].find((n) => n.textContent?.includes("Q3 retention forecast"))
	return card !== undefined && getComputedStyle(card).display !== "none"
}

// a chip at the right edge of a container that clips, as in a scrolling panel
const EdgeHost = Html.component({ name: "CiteEdgeHost", model: Schema.Struct({}), message: Schema.Never }).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		h.div.attrs({ id: "clip", style: "overflow: auto; width: 420px; padding-top: 160px" }).children(
			h.p.attrs({ style: "text-align: end; margin: 0" }).children(
				"Pricing changed",
				CiteChip(h, { id: "p", label: "3", title: "Pricing change rollout", source: "#revenue", href: "#pricing" }),
			),
		),
})

describe("Citations", () => {
	it("Escape hides the source card under the pointer or focus, until it's shown again", async () => {
		const mounted = mount(Host, {})
		dispose = mounted.dispose
		const chip = await find<HTMLAnchorElement>(mounted.root, "a[aria-label^='Source 1']")
		await userEvent.hover(chip)
		await until(() => cardShown(mounted.root), "hover shows the card")
		await userEvent.keyboard("{Escape}")
		await until(() => !cardShown(mounted.root), "Escape hides it while the pointer stays")
		await userEvent.unhover(chip)
		chip.focus()
		await until(() => cardShown(mounted.root), "focus shows it again")
		await userEvent.keyboard("{Escape}")
		await until(() => !cardShown(mounted.root), "Escape hides it while focus stays")
		expect(document.activeElement).toBe(chip)
		await userEvent.keyboard("{Tab}")
		await userEvent.keyboard("{Shift>}{Tab}{/Shift}")
		await until(() => cardShown(mounted.root), "coming back shows it")
	})

	it("a hidden card takes no room, and near a clipping edge the card lines up with its chip's end", async () => {
		const mounted = mount(EdgeHost, {})
		dispose = mounted.dispose
		const clip = await find<HTMLElement>(mounted.root, "#clip")
		expect(clip.scrollWidth).toBe(clip.clientWidth)
		const chip = await find<HTMLAnchorElement>(mounted.root, "a[aria-label^='Source 3']")
		await userEvent.hover(chip)
		const card = () => [...mounted.root.querySelectorAll<HTMLElement>('[aria-hidden="true"]')].find((n) => n.textContent?.includes("Pricing change rollout"))
		await until(() => card() !== undefined && getComputedStyle(card()!).display !== "none", "hover shows the card")
		expect(card()!.getBoundingClientRect().right).toBeLessThanOrEqual(clip.getBoundingClientRect().right + 1)
		expect(clip.scrollWidth).toBe(clip.clientWidth)
	})
})
