import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

// The CSS an install copies into an app sets the page's base (the root, elements, roles), never a
// piece's markup: a selector into a piece breaks on its next change. Pieces style themselves with
// StyleX, and callers change them through variants, token groups and slots.

const cssIn = (dir: string): ReadonlyArray<string> =>
	readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
		entry.isDirectory() ? cssIn(join(dir, entry.name)) : entry.name.endsWith(".css") ? [join(dir, entry.name)] : [])

/** Every selector of a stylesheet, comments and at-rule preludes left out. */
const selectorsOf = (css: string) =>
	[...css.replaceAll(/\/\*[\s\S]*?\*\//gu, "").matchAll(/([^{};]+)\{/gu)]
		.map((match) => match[1]!.trim())
		.filter((prelude) => !prelude.startsWith("@") && !/^(from|to|\d+%)$/u.test(prelude))
		.flatMap((prelude) => prelude.split(",").map((selector) => selector.trim()))

describe("shipped CSS", () => {
	it("styles the page's base, not a piece's classes or data attributes", () => {
		const reaching = cssIn("registry").flatMap((file) =>
			selectorsOf(readFileSync(file, "utf8"))
				// a class, or a data attribute anywhere but on the root, names markup a piece owns
				.filter((selector) => /\.[a-z_-]/iu.test(selector.replaceAll(/\([^)]*\)/gu, "")) || /(?<!:root)\[data-/u.test(selector))
				.map((selector) => `${file}: ${selector}`))
		expect(reaching).toEqual([])
	})
})
