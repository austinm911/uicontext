import { describe, expect, it } from "vitest"
import { blockCategories, blocks } from "../scripts/blocks.ts"
import { checkoutTotals, formatCardNumber, formatExpiry, luhn } from "../src/blocks/saas/Checkout.ts"
import { codeDigits } from "../src/blocks/saas/CodeField.ts"
import { confirmsName } from "../src/blocks/saas/DangerZone.ts"
import { clock, emailProblem, formatMoney } from "../src/blocks/saas/form.ts"
import { dayLabel, shortTime } from "../src/blocks/saas/NotificationCenter.ts"
import { passwordStrength } from "../src/blocks/saas/Password.ts"
import { yearlySaving } from "../src/blocks/saas/Pricing.ts"
import { photoProblem } from "../src/blocks/saas/ProfileSettings.ts"
import { groupKey } from "../src/blocks/saas/TwoFactor.ts"
import { slugify, slugProblem, splitEmails } from "../src/blocks/saas/WorkspaceSetup.ts"

describe("app blocks: the checks behind the forms", () => {
	it("scores passwords by length and mix, and flags the common ones", () => {
		expect(passwordStrength("").score).toBe(0)
		expect(passwordStrength("abc").label).toBe("Too short")
		expect(passwordStrength("password1").label).toBe("Too common")
		expect(passwordStrength("aaaaaaaaaaaa").label).toBe("Too common")
		expect(passwordStrength("harbor lights").label).toBe("Fair")
		expect(passwordStrength("Harbor-lights-2026!")).toMatchObject({ score: 4, hint: null })
	})

	it("reads emails and one-time codes as people type and paste them", () => {
		expect(emailProblem("")).toBe("Enter your email.")
		expect(emailProblem("ada@")).toMatch(/name@company/u)
		expect(emailProblem(" ada@larkspur.studio ")).toBeUndefined()
		expect(codeDigits("123 456")).toBe("123456")
		expect(codeDigits("12a3-45678")).toBe("123456")
		expect(clock(59)).toBe("0:59")
		expect(clock(60)).toBe("1:00")
		expect(groupKey("JBSWY3DPEHPK3PXP")).toBe("JBSW Y3DP EHPK 3PXP")
	})

	it("makes workspace addresses and splits pasted invite lists", () => {
		expect(slugify("Café Ünïcode & Co")).toBe("cafe-unicode-co")
		expect(slugify("  --Larkspur  Studio--  ")).toBe("larkspur-studio")
		expect(slugProblem("ab")).toMatch(/3 characters/u)
		expect(slugProblem("bad-slug!")).toMatch(/lowercase/u)
		expect(slugProblem("larkspur-studio")).toBeUndefined()
		expect(splitEmails("ana@x.co, bad; ben@x.co\nc@x.co ")).toEqual(["ana@x.co", "bad", "ben@x.co", "c@x.co"])
	})

	it("formats card fields and totals an order", () => {
		expect(formatCardNumber("4242424242424242")).toBe("4242 4242 4242 4242")
		expect(luhn("4242424242424242")).toBe(true)
		expect(luhn("4242424242424241")).toBe(false)
		expect(formatExpiry("1", "")).toBe("1")
		expect(formatExpiry("3", "")).toBe("03 / ")
		expect(formatExpiry("1125", "")).toBe("11 / 25")
		// Backspace over the slash takes the month's last digit with it
		expect(formatExpiry("11 /", "11 / ")).toBe("1")
		const plan = { id: "pro", name: "Pro", monthly: 15, yearly: 12 }
		expect(checkoutTotals({ plan, period: "yearly", tax: null, promo: null }, 8)).toMatchObject({ subtotal: 1152, tax: 0, total: 1152 })
		const taxed = checkoutTotals({ plan, period: "yearly", tax: { label: "Sales tax", rate: 0.0875 }, promo: { code: "SAVE20", percentOff: 20, label: "" } }, 8)
		expect(taxed).toMatchObject({ subtotal: 1152, discount: 230.4, tax: 80.64 })
		expect(taxed.total).toBeCloseTo(1002.24)
		expect(formatMoney(12, "USD", { whole: true, locale: "en-US" })).toBe("$12")
		expect(formatMoney(211.5, "USD", { locale: "en-US" })).toBe("$211.50")
	})

	it("says what a year saves, from the plans' own prices", () => {
		expect(yearlySaving([{ id: "a", name: "A", description: "", monthly: 15, yearly: 12, features: [], cta: "" }, { id: "b", name: "B", description: "", monthly: null, yearly: null, features: [], cta: "" }])).toBe(20)
		expect(yearlySaving([])).toBe(0)
	})

	it("groups notifications by day in the reader's zone, and times them briefly", () => {
		const now = "2026-12-01T15:30:00Z"
		expect(dayLabel("2026-12-01T09:00:00Z", now, { timeZone: "UTC" })).toBe("Today")
		expect(dayLabel("2026-11-30T23:30:00Z", now, { timeZone: "UTC" })).toBe("Yesterday")
		// half past eleven at night in UTC is already tomorrow in Tokyo
		expect(dayLabel("2026-11-30T23:30:00Z", "2026-12-01T12:00:00Z", { timeZone: "Asia/Tokyo" })).toBe("Today")
		expect(dayLabel("2026-11-27T10:00:00Z", now, { timeZone: "UTC", locale: "en-US" })).toBe("Friday")
		expect(dayLabel("2026-11-18T08:30:00Z", now, { timeZone: "UTC", locale: "en-US" })).toBe("November 18")
		expect(shortTime("2026-12-01T15:29:30Z", now)).toBe("now")
		expect(shortTime("2026-12-01T15:24:00Z", now)).toBe("6m")
		expect(shortTime("2026-12-01T13:05:00Z", now)).toBe("2h")
	})

	it("checks photos and the typed name before anything destructive", () => {
		expect(photoProblem({ type: "text/plain", size: 10 })).toMatch(/PNG/u)
		expect(photoProblem({ type: "image/png", size: 6 * 1024 * 1024 })).toMatch(/6\.0 MB/u)
		expect(photoProblem({ type: "image/webp", size: 1000 })).toBeNull()
		expect(confirmsName(" larkspur studio ", "Larkspur Studio")).toBe(true)
		expect(confirmsName("Larkspur", "Larkspur Studio")).toBe(false)
	})

	it("files every block under a catalog group, with files that exist in the source tree", () => {
		for (const [slug, block] of Object.entries(blocks)) {
			expect(Object.keys(blockCategories), slug).toContain(block.category)
			expect(block.source, slug).toMatch(/^src\/blocks\//u)
			for (const file of block.files) expect(file, slug).toMatch(/^src\//u)
		}
	})
})
