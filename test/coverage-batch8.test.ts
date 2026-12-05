import { describe, expect, it } from "vitest"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { BarList, barShares } from "../src/BarList.ts"
import { dayLabel, groupByDay } from "../src/DateDivider.ts"
import { FactGrid } from "../src/FactGrid.ts"
import { InlineNotice } from "../src/InlineNotice.ts"
import { moreLabel, ShowMore } from "../src/ShowMore.ts"
import { SplitView } from "../src/SplitView.ts"
import { ssr, textOf } from "./kit-harness.ts"

const page = (view: (h: Html.H<never>) => unknown) =>
	Html.component({ name: "Page", model: Schema.Struct({}), message: Schema.Never }).make({ init: () => ({}), update: ($) => $.model, view: (h) => view(h as never) as never })

describe("date divider", () => {
	const now = "2026-12-04T16:30:00Z"
	it("names a day against now, with the year only once it isn't this one", () => {
		expect(dayLabel("2026-12-04T01:00:00Z", { now, timeZone: "UTC", locale: "en-GB" })).toBe("Today")
		expect(dayLabel("2026-12-03T23:59:00Z", { now, timeZone: "UTC", locale: "en-GB" })).toBe("Yesterday")
		expect(dayLabel("2026-12-05T09:00:00Z", { now, timeZone: "UTC", locale: "en-GB" })).toBe("Tomorrow")
		expect(dayLabel("2026-12-01T09:00:00Z", { now, timeZone: "UTC", locale: "en-GB" })).toBe("Tuesday")
		expect(dayLabel("2026-11-20T09:00:00Z", { now, timeZone: "UTC", locale: "en-GB" })).toBe("20 November")
		expect(dayLabel("2025-12-29T09:00:00Z", { now, timeZone: "UTC", locale: "en-GB" })).toBe("29 December 2025")
	})

	it("counts days in the reader's time zone", () => {
		// 01:00 UTC on the 4th is the evening of the 3rd in New York
		expect(dayLabel("2026-12-04T01:00:00Z", { now, timeZone: "America/New_York" })).toBe("Yesterday")
		const groups = groupByDay(["2026-12-04T15:00:00Z", "2026-12-04T01:00:00Z", "2026-12-03T14:00:00Z"], (x) => x, { now, timeZone: "America/New_York" })
		expect(groups.map((g) => [g.label, g.items.length])).toEqual([["Today", 1], ["Yesterday", 2]])
	})
})

describe("bar list", () => {
	it("measures bars against the largest, and never below zero", () => {
		expect(barShares([50, 100, 25])).toEqual([0.5, 1, 0.25])
		expect(barShares([0, 0])).toEqual([0, 0])
		expect(barShares([-5, 10])).toEqual([0, 1])
	})

	it("ranks largest first, with values and shares as text", async () => {
		const html = await ssr(page((h) => BarList(h, { label: "Top pages", share: true, items: [{ id: "a", label: "/a", value: 25 }, { id: "b", label: "/b", value: 75 }] })), {})
		expect(textOf(html).indexOf("/b")).toBeLessThan(textOf(html).indexOf("/a"))
		expect(textOf(html)).toContain("75")
		expect(textOf(html)).toContain("75%")
		expect(html).toContain('aria-label="Top pages"')
	})
})

describe("show more", () => {
	it("says how many show and what the next press adds", async () => {
		const html = await ssr(page((h) => ShowMore(h, { shown: 20, total: 134, noun: "order", step: 20, onMore: undefined as never })), {})
		expect(textOf(html)).toContain("Showing 20 of 134 orders")
		expect(textOf(html)).toContain("Show 20 more")
	})

	it("waits while a page loads, and drops the button once all show", async () => {
		const loading = await ssr(page((h) => ShowMore(h, { shown: 20, total: 134, noun: "order", loading: true, onMore: undefined as never })), {})
		expect(loading).toContain('aria-disabled="true"')
		expect(textOf(loading)).toContain("Loading")
		const all = await ssr(page((h) => ShowMore(h, { shown: 3, total: 3, noun: "reply", nouns: "replies", onMore: undefined as never })), {})
		expect(textOf(all)).toContain("All 3 replies shown")
		expect(all).not.toContain("<button")
	})

	it("writes a list cut short", () => {
		expect(moreLabel(["Ada", "Tomás"], 7, "en")).toBe("Ada, Tomás, and 5 more")
		expect(moreLabel(["Ada", "Tomás"], 2, "en")).toBe("Ada and Tomás")
	})
})

describe("inline notice", () => {
	it("is a polite status, or an alert for an error", async () => {
		const ok = await ssr(page((h) => InlineNotice(h, { tone: "success", text: "Saved." })), {})
		expect(ok).toContain('role="status"')
		const bad = await ssr(page((h) => InlineNotice(h, { tone: "danger", text: "Couldn't save." })), {})
		expect(bad).toContain('role="alert"')
		const empty = await ssr(page((h) => InlineNotice(h, { tone: "success", text: "" })), {})
		expect(empty).toContain('role="status"')
		expect(empty).not.toContain("<svg")
	})
})

describe("fact grid", () => {
	it("is a description list, label before value", async () => {
		const html = await ssr(page((h) => FactGrid(h, { label: "Account", facts: [{ label: "Seats", value: "48 of 50", hint: "2 left" }] })), {})
		expect(html).toContain("<dl")
		expect(html.indexOf("<dt")).toBeLessThan(html.indexOf("<dd"))
		expect(textOf(html)).toContain("48 of 50")
	})
})

describe("split view", () => {
	it("names both sides and offers Back to the list", async () => {
		const html = await ssr(page((h) => SplitView(h, { listLabel: "Inbox", detailLabel: "Message", backLabel: "Inbox", open: true, onBack: undefined as never, list: h.ul.children(), detail: h.p.children("Hello") })), {})
		expect(html).toContain('aria-label="Inbox"')
		expect(html).toContain('aria-label="Message"')
		expect(textOf(html)).toContain("Back to Inbox")
	})
})
