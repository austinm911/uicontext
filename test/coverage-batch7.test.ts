import { describe, expect, it } from "vitest"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { Chip } from "../src/Chip.ts"
import { ColorDot } from "../src/ColorDot.ts"
import { countText, countWords } from "../src/CountBadge.ts"
import { EmptyNote } from "../src/EmptyNote.ts"
import { GroupHeader } from "../src/GroupHeader.ts"
import { PersonLabel } from "../src/PersonLabel.ts"
import { HelpdeskNav } from "../www/src/examples/count-badge/demo.ts"
import { IssueFilters } from "../www/src/examples/chip/demo.ts"
import { TaskGroups } from "../www/src/examples/group-header/demo.ts"
import { ssr, textOf } from "./kit-harness.ts"

const page = (view: (h: Html.H<never>) => unknown) =>
	Html.component({ name: "Page", model: Schema.Struct({}), message: Schema.Never }).make({ init: () => ({}), update: ($) => $.model, view: (h) => view(h as never) as never })

describe("count badge", () => {
	it("caps the number it shows and says what it counts", () => {
		expect(countText(7)).toBe("7")
		expect(countText(142)).toBe("99+")
		expect(countText(1284, 9999)).toBe("1,284")
		expect(countWords({ count: 1, noun: "unread message" })).toBe("1 unread message")
		expect(countWords({ count: 3, noun: "reply", nouns: "replies" })).toBe("3 replies")
		expect(countWords({ count: 142, noun: "notification" })).toBe("More than 99 notifications")
		expect(countWords({ dot: true, label: "New activity" })).toBe("New activity")
	})

	it("draws nothing at 0, and hides the digits behind their words", async () => {
		const html = await ssr(page((h) => HelpdeskNav(h)), {})
		expect(textOf(html)).toContain("3 unread conversations")
		expect(textOf(html)).toContain("More than 99 mentions")
		expect(html).not.toContain("0 drafts")
	})
})

describe("person label", () => {
	it("hides the avatar, keeps the name, and says presence in words", async () => {
		const html = await ssr(page((h) => PersonLabel(h, { person: { id: "ada", name: "Ada Okafor", presence: "away" }, meta: "Head of Product", href: "/people/ada" })), {})
		expect(html).toContain('href="/people/ada"')
		expect(html).toMatch(/aria-hidden="true"[^>]*>|role="presentation"/u)
		expect(textOf(html)).toContain(", away")
		expect(textOf(html)).toContain("Head of Product")
	})
})

describe("chip", () => {
	it("is a toggle only with selected, and names its ×", async () => {
		const html = await ssr(page((h) => h.div.children(
			Chip(h, { label: "Remote", selected: true, onPress: "toggle" as never }),
			Chip(h, { label: "Status: Open", onRemove: "remove" as never }),
			Chip(h, { label: "Linen", href: "/linen" }),
		)), {})
		expect(html).toContain('aria-label="Remove Status: Open"')
		expect(html).toContain('href="/linen"')
	})

	it("lists applied filters, each removable, and toggles quick ones", async () => {
		const html = await ssr(IssueFilters, {})
		expect(html.match(/aria-label="Remove /gu)).toHaveLength(4)
		expect(html).toContain('aria-pressed="true"')
		expect(html.match(/aria-pressed="false"/gu)).toHaveLength(3)
		expect(html).toContain('aria-label="Applied filters"')
	})
})

describe("group header", () => {
	it("is a heading with its count, and a toggle that says whether its rows show", async () => {
		const html = await ssr(TaskGroups, {})
		expect(html.match(/<h3/gu)).toHaveLength(4)
		expect(html).toContain('aria-expanded="false" aria-controls="tasks-done"')
		expect(html).toContain('aria-controls="tasks-overdue"')
		expect(textOf(html)).toContain("Overdue 3")
	})

	it("is a plain heading without onToggle", async () => {
		const html = await ssr(page((h) => GroupHeader(h, { title: "Waiting on others", count: 3, headingLevel: 2 })), {})
		expect(html).toContain("<h2")
		expect(html).not.toContain("<button")
	})
})

describe("color dot and empty note", () => {
	it("hides an unlabeled dot and names a labeled one", async () => {
		const html = await ssr(page((h) => h.div.children(ColorDot(h, { color: "#7c3aed" }), ColorDot(h, { color: "#2563eb", shape: "square", label: "Work calendar" }))), {})
		expect(html).toContain('aria-hidden="true"')
		expect(html).toContain('role="img" aria-label="Work calendar"')
		expect(html).toMatch(/style="[^"]*#7c3aed/u)
	})

	it("says what's missing, with a link or a button to fix it", async () => {
		const html = await ssr(page((h) => h.div.children(EmptyNote(h, { text: "No notes yet.", action: { label: "Write one", href: "#notes" } }))), {})
		expect(textOf(html)).toContain("No notes yet.")
		expect(html).toContain('href="#notes"')
	})
})
