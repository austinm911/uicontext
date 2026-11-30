import { describe, expect, it } from "vitest"
import { CitedProse } from "../src/kit/Cite.ts"
import { Prose } from "../src/kit/Prose.ts"
import { serverHtml } from "./kitHarness.ts"

// Prose takes extra Markdown views merged over its own, so views built on it keep its styles.

const classOf = (html: string, tag: string) => html.match(new RegExp(`<${tag} [^>]*class="([^"]*)"`, "u"))?.[1]

describe("Prose", () => {
	it("merges extra views over its own and keeps its styles on the rest", async () => {
		const plain = await serverHtml((h) => Prose(h, "Hello **there**\n\n`x`"))
		const extra = await serverHtml((h) =>
			Prose(h, "Hello **there**\n\n`x`", { views: { Strong: (h, _s, content) => h.mark.children(...content) } }),
		)
		expect(extra).toContain("<mark>there</mark>")
		expect(plain).toContain("<strong>there</strong>")
		expect(classOf(extra, "p")).toBe(classOf(plain, "p"))
		expect(classOf(extra, "code")).toBe(classOf(plain, "code"))
	})

	it("renders Markdown as elements, never as HTML", async () => {
		const html = await serverHtml((h) => Prose(h, "<img src=x onerror=alert(1)>"))
		expect(html).not.toContain("<img")
	})

	it("is what CitedProse renders with: the same paragraph styles, with chips for markers", async () => {
		const citations = [{ id: "s1", label: "1", title: "Q3 forecast" }]
		const plain = await serverHtml((h) => Prose(h, "Up 12%."))
		const cited = await serverHtml((h) => CitedProse(h, "Up 12% [1].", citations))
		expect(classOf(cited, "p")).toBe(classOf(plain, "p"))
		expect(cited).toContain('aria-label="Source 1: Q3 forecast"')
	})
})
