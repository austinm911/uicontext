import { describe, expect, it } from "vitest"
import { contrastRatio, createAppTheme, textOn, themeAttrs } from "../src/AppTheme.ts"
import { choice, color, status } from "../src/tokens.stylex.ts"

const property = (variable: string) => /var\((--[^,)\s]+)/u.exec(variable)?.[1] ?? variable

describe("createAppTheme", () => {
	it("sets the accent, picks text that reads on it, and rings focus in the accent", () => {
		const theme = createAppTheme({ accent: { light: "#47730e", dark: "#b9e65f" } })
		expect(theme.vars[property(color.accent)]).toBe("light-dark(#47730e, #b9e65f)")
		expect(theme.vars[property(color.accentFg)]).toBe("light-dark(#ffffff, #18181b)")
		expect(theme.vars[property(color.focusRing)]).toBe("light-dark(#47730e, #b9e65f)")
		expect(theme.issues).toEqual([])
		expect(theme.scheme).toBe("system")
		// "system" leaves the scheme to the page, so the person's pick on <html> shows
		expect(theme.style).not.toContain("color-scheme")
	})

	it("writes any other token group the app names, and keeps the rest", () => {
		const theme = createAppTheme({
			accent: "#1868b7",
			scheme: "dark",
			color: { app: { light: "#fbfaf8", dark: "#191919" } },
			status: { done: { light: "#13723a", dark: "#4ade80" } },
			choice: { red: "#b42318" },
		})
		expect(theme.vars[property(color.accent)]).toBe("#1868b7")
		expect(theme.vars[property(color.app)]).toBe("light-dark(#fbfaf8, #191919)")
		expect(theme.vars[property(status.done)]).toBe("light-dark(#13723a, #4ade80)")
		expect(theme.vars[property(choice.red)]).toBe("#b42318")
		expect(theme.vars[property(color.fg)]).toBeUndefined()
		expect(theme.style.endsWith("color-scheme: dark")).toBe(true)
	})

	it("sets each token's public name too, so Tailwind classes follow the app's theme", () => {
		const theme = createAppTheme({ accent: "#1868b7", status: { done: "#4f46e5" } })
		expect(theme.vars["--uic-color-accent"]).toBe("#1868b7")
		expect(theme.vars["--uic-color-accent-fg"]).toBe(theme.vars[property(color.accentFg)])
		expect(theme.vars["--uic-status-done"]).toBe("#4f46e5")
		expect(theme.style).toContain("--uic-color-focus-ring: #1868b7")
	})

	it("says where the accent misses contrast", () => {
		const theme = createAppTheme({ accent: "#facc15", accentFg: "#ffffff" })
		expect(theme.issues.some((issue) => issue.startsWith("accentFg on accent in light"))).toBe(true)
		expect(theme.issues.some((issue) => issue.startsWith("accent on panel in light"))).toBe(true)
	})

	it("merges with an element's own StyleX attributes", () => {
		const theme = createAppTheme({ accent: "#1868b7", scheme: "light" })
		expect(themeAttrs(theme)).toEqual({ class: undefined, style: theme.style })
		expect(themeAttrs(theme, { class: "x", style: "--y: 1px" })).toEqual({ class: "x", style: `${theme.style}; --y: 1px` })
	})
})

describe("contrast helpers", () => {
	it("measures WCAG contrast and picks readable text", () => {
		expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21)
		expect(textOn("#facc15")).toBe("#18181b")
		expect(textOn("#1d4ed8")).toBe("#ffffff")
		expect(() => contrastRatio("red", "#000000")).toThrow()
	})
})
