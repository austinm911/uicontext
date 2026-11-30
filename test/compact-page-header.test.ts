import { describe, expect, it } from "vitest"
import { PageHeader as CollectionPageHeader } from "../src/compact-dashboard/collection.ts"
import { PageHeader } from "../src/compact-dashboard/page-header.ts"
import { serverHtml } from "./kitHarness.ts"

describe("compact page header", () => {
	it("composes native heading, breadcrumb, and actions for a create screen", async () => {
		const html = await serverHtml((h) => PageHeader(h, {
			title: "New session",
			breadcrumb: [h.a.attr("href", "/sessions").children("Sessions")],
			accessory: [h.span.children("Draft")],
			actions: [h.button.attr("type", "button").children("Start session")],
			description: "Choose an agent and environment.",
		}))
		expect(html).toContain('aria-label="Breadcrumb"')
		expect(html).toContain('href="/sessions"')
		expect(html).toMatch(/<h1[^>]*>New session<\/h1>/u)
		expect(html).toContain("Draft")
		expect(html).toContain("Start session")
		expect(html).toContain("Choose an agent and environment.")
	})

	it("preserves collection headers with a copyable ID and focusable title", async () => {
		const id = "sess_1234567890abcdef"
		const html = await serverHtml((h) => CollectionPageHeader(h, { title: "Session", id, focus: true }))
		expect(html).toMatch(/<h1[^>]*tabindex="-1"[^>]*>Session<\/h1>/u)
		expect(html).toContain(`title="${id}"`)
		expect(html).toContain('aria-label="Copy ID"')
	})
})
