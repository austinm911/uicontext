import { describe, expect, it } from "vitest"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { splitMatch } from "../src/Autocomplete.ts"
import { toggledAll, toggledChoice } from "../src/CheckboxGroup.ts"
import { Separator } from "../src/Separator.ts"
import { moveItem } from "../src/SortableList.ts"
import { StatusTimeline } from "../src/StatusTimeline.ts"
import { EmailSettings } from "../www/src/examples/checkbox-group/demo.ts"
import { ProjectHeader } from "../www/src/examples/inline-edit/demo.ts"
import { QuarterPriorities } from "../www/src/examples/sortable-list/demo.ts"
import { ssr, textOf } from "./kit-harness.ts"

const page = (view: (h: Html.H<never>) => unknown) =>
	Html.component({ name: "Page", model: Schema.Struct({}), message: Schema.Never }).make({ init: () => ({}), update: ($) => $.model, view: (h) => view(h as never) as never })

describe("checkbox group", () => {
	const options = [{ value: "a", label: "A" }, { value: "b", label: "B" }, { value: "c", label: "C", disabled: true }]

	it("keeps the options' order when one turns on", () => {
		expect(toggledChoice(options, ["b"], "a", true)).toEqual(["a", "b"])
		expect(toggledChoice(options, ["a", "b"], "a", false)).toEqual(["b"])
	})

	it("turns every enabled choice on or off with All, and leaves disabled ones alone", () => {
		expect(toggledAll(options, ["c"], true)).toEqual(["a", "b", "c"])
		expect(toggledAll(options, [], true)).toEqual(["a", "b"])
		expect(toggledAll(options, ["a", "c"], false)).toEqual(["c"])
	})

	it("is a fieldset with its legend, and All shows a dash while some are on", async () => {
		const html = await ssr(EmailSettings, {})
		expect(html).toMatch(/<fieldset[^>]*>\s*<legend/)
		expect(textOf(html)).toContain("Email me about")
		expect(html).toContain('aria-checked="mixed"')
	})
})

describe("separator", () => {
	it("is a separator with its word, or draws only when decorative", async () => {
		const html = await ssr(page((h) => h.div.children(Separator(h, { label: "or" }), Separator(h, { orientation: "vertical", decorative: true }))), {})
		expect(html).toMatch(/role="separator"[^>]*>[\s\S]*or/)
		expect(html).toContain('role="none"')
	})
})

describe("sortable list", () => {
	it("moves an item and clamps where it lands", () => {
		expect(moveItem(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"])
		expect(moveItem(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"])
		expect(moveItem(["a", "b", "c"], 1, 9)).toEqual(["a", "c", "b"])
		const same = ["a"]
		expect(moveItem(same, 0, 0)).toBe(same)
	})

	it("is a named list with a grip button per row", async () => {
		const html = await ssr(QuarterPriorities, {})
		expect(html).toContain('aria-label="Q1 priorities"')
		expect(html).toContain('aria-label="Move SAML single sign-on"')
		expect(html.match(/aria-label="Move /g)).toHaveLength(5)
	})
})

describe("inline edit", () => {
	it("reads as text in a button that says what it edits", async () => {
		const html = await ssr(ProjectHeader, {})
		expect(html).toContain('aria-label="Checkout redesign, edit project name"')
		expect(html).toContain('aria-label="Add a one-line summary, edit summary, empty"')
		expect(textOf(html)).toContain("Add a one-line summary")
		expect(html).not.toContain("<input")
	})
})

describe("autocomplete", () => {
	it("splits a suggestion around the typed text, case ignored", () => {
		expect(splitMatch("Product designer", "des")).toEqual(["Product ", "des", "igner"])
		expect(splitMatch("Product designer", "PROD")).toEqual(["", "Prod", "uct designer"])
		expect(splitMatch("Staff engineer", "xyz")).toEqual(["Staff engineer", "", ""])
		expect(splitMatch("Staff engineer", "  ")).toEqual(["Staff engineer", "", ""])
	})
})

describe("status timeline", () => {
	it("is an ordered list that says each step's state in words and marks the current one", async () => {
		const html = await ssr(
			page((h) =>
				StatusTimeline(h, {
					label: "Refund",
					steps: [{ title: "Requested", state: "done", time: "2 Dec", datetime: "2026-12-02" }, { title: "Approved", state: "current" }, { title: "Paid", state: "upcoming" }, { title: "Bounced", state: "failed" }],
				})),
			{},
		)
		expect(html).toMatch(/<ol[^>]*aria-label="Refund"/)
		expect(textOf(html)).toContain("Done: Requested")
		expect(textOf(html)).toContain("Now: Approved")
		expect(textOf(html)).toContain("Failed: Bounced")
		expect(html).toMatch(/<li[^>]*aria-current="step"/)
		expect(html).toContain('<time datetime="2026-12-02"')
	})
})
