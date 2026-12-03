import { describe, expect, it } from "vitest"
import { blocks } from "../scripts/blocks.ts"
import { contactProblems } from "../src/blocks/marketing/Contact.ts"
import { longDate, readingTime } from "../src/blocks/marketing/Content.ts"
import { isIconName } from "../src/blocks/saas/Icons.ts"

describe("marketing blocks", () => {
	it("checks a contact message field by field", () => {
		expect(contactProblems({ name: "", email: "", message: "" })).toEqual({
			name: "Enter your name.",
			email: "Enter your email.",
			message: "Write a few words about what you need.",
		})
		expect(contactProblems({ name: "Ada", email: "ada@larkspur", message: "Hi" }).email).toMatch(/like name@company/u)
		expect(contactProblems({ name: "Ada", email: "ada@larkspur.example", message: "x".repeat(4001) }).message).toMatch(/4,000/u)
		expect(contactProblems({ name: " Ada ", email: "ada@larkspur.example", message: "Hi" })).toEqual({ name: undefined, email: undefined, message: undefined })
	})

	it("writes a day the same in every time zone, and never reads zero minutes", () => {
		expect(longDate("2026-11-28", "en-US")).toBe("November 28, 2026")
		expect(longDate("2026-01-01", "en-GB")).toBe("1 January 2026")
		expect(readingTime(0.2)).toBe("1 min read")
		expect(readingTime(9)).toBe("9 min read")
	})

	it("takes icon names from data only when the set has them", () => {
		expect(isIconName("bolt")).toBe(true)
		expect(isIconName("toString")).toBe(false)
		expect(isIconName("rocket")).toBe(false)
	})

	it("lists about 25 sections in the marketing group, each from the marketing or pricing source", () => {
		const marketing = Object.entries(blocks).filter(([, block]) => block.category === "marketing")
		expect(marketing.length).toBeGreaterThanOrEqual(25)
		for (const [slug, block] of marketing) expect(block.source, slug).toMatch(/^src\/blocks\/(marketing\/|saas\/Pricing\.ts)/u)
	})
})
