import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import * as themes from "../src/themes.stylex.ts"
import { themeNames } from "../src/themeValues.ts"
import { publicTokens } from "../src/tokens.stylex.ts"
import { parseTheme, utilityOf } from "../www/src/Tailwind.ts"

const css = readFileSync(new URL("../registry/tailwind-theme.css", import.meta.url), "utf8")
const mapped = [...css.matchAll(/^\t(--[\w-]+): var\((--uic-[\w-]+)\);$/gmu)].map(([, name, token]) => ({ name: name!, token: token! }))

describe("the Tailwind theme", () => {
	it("maps the roles people reach for to Tailwind's namespaces", () => {
		const names = new Map(mapped.map(({ name, token }) => [name, token]))
		expect(names.get("--color-surface")).toBe("--uic-surface-card")
		expect(names.get("--color-muted")).toBe("--uic-color-muted")
		expect(names.get("--radius-control")).toBe("--uic-corner-control")
		expect(names.get("--shadow-menu")).toBe("--uic-elevation-menu")
		expect(names.get("--spacing-control")).toBe("--uic-density-control")
		expect(names.get("--transition-duration-base")).toBe("--uic-motion-base")
		expect(names.get("--transition-duration-drawer")).toBe("--uic-tempo-drawer")
		expect(names.get("--text-page-title--line-height")).toBe("--uic-typography-page-title-line-height")
		expect(new Set(mapped.map(({ name }) => name)).size).toBe(mapped.length)
	})

	it("reads only tokens StyleX defines under a stable name", () => {
		const defined = new Set(Object.keys(publicTokens))
		for (const { token } of mapped) expect(defined, token).toContain(token)
		// a stable name is the variable itself, not a hash
		expect(publicTokens["--uic-surface-card"]).toBe("var(--uic-surface-card)")
	})

	it("is set by every design language, beside its StyleX groups", () => {
		for (const name of themeNames) {
			const list: ReadonlyArray<unknown> = themes[name]
			expect(list, name).toContain(themes[`${name}Public`])
		}
	})

	it("lists every variable on the docs page, with the class it makes", () => {
		const groups = parseTheme(css)
		const listed = groups.flatMap((group) => group.variables)
		expect(listed.length).toBe(mapped.filter(({ name }) => !name.slice(2).includes("--")).length)
		expect(groups.map((group) => group.title)).toContain("Colors")
		expect(utilityOf("--color-surface")).toBe("bg-surface")
		expect(utilityOf("--font-weight-medium")).toBe("font-medium")
		expect(utilityOf("--transition-duration-base")).toBe("duration-base")
		expect(utilityOf("--spacing-control")).toBe("h-control")
		expect(utilityOf("--blur-material")).toBe("backdrop-blur-material")
	})
})
