import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

// What the TypeScript lint checks in StyleX (eslint.config.js), checked here in the stylesheets and
// the page: hover only on fine pointers, no vh, and a viewport that reaches the screen's edges.

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//gu, "")
const sheets = { site: read("../www/src/base.css"), app: read("../registry/app-setup/base.css") }
const html = read("../www/index.html")

/** Each rule's selector, with the at-rules it sits in. */
const rules = (css: string) => {
	const out: Array<{ readonly selector: string; readonly within: ReadonlyArray<string> }> = []
	const stack: Array<string> = []
	let prelude = ""
	for (const char of css) {
		if (char === "{") {
			const head = prelude.trim()
			if (!head.startsWith("@")) out.push({ selector: head, within: [...stack] })
			stack.push(head)
			prelude = ""
		} else if (char === "}") {
			stack.pop()
			prelude = ""
		} else if (char === ";") prelude = ""
		else prelude += char
	}
	return out
}

describe.each(Object.entries(sheets))("the %s stylesheet", (_, css) => {
	it("shows hover only to a fine pointer, so a tap doesn't leave it stuck", () => {
		const ungated = rules(css).filter(({ selector, within }) =>
			selector.includes(":hover")
			&& !within.some((at) => at === "@media (hover: hover) and (pointer: fine)" || at.startsWith("@media (prefers-reduced-motion")))
		expect(ungated.map(({ selector }) => selector)).toEqual([])
	})

	it("sizes by the visible viewport, not vh", () => {
		expect(css.match(/[\d.]vh\b/gu) ?? []).toEqual([])
	})

	it("keeps fields at 16px on touch screens, so focusing one doesn't zoom the page", () => {
		expect(css).toMatch(/@media \(pointer: coarse\) \{\s*input,\s*select,\s*textarea \{\s*font-size: max\(16px, 1em\);/u)
	})
})

describe("the site's page", () => {
	it("reaches the screen's edges and leaves zoom alone", () => {
		const viewport = /<meta name="viewport" content="([^"]+)"/u.exec(html)?.[1] ?? ""
		expect(viewport).toContain("viewport-fit=cover")
		expect(viewport).not.toMatch(/maximum-scale|user-scalable/u)
	})

	it("colors the status bar for each scheme", () => {
		expect(html).toContain('<meta name="theme-color" media="(prefers-color-scheme: light)"')
		expect(html).toContain('<meta name="theme-color" media="(prefers-color-scheme: dark)"')
	})
})
