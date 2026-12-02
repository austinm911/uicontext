import { describe, expect, it } from "vitest"
import { formatCount, formatNumber, initials, middleTruncate } from "../src/domain/Format.ts"
import { relativeTime } from "../src/domain/Time.ts"

describe("formatCount", () => {
	it("agrees with the count and separates thousands", () => {
		expect(formatCount(0, "member")).toBe("0 members")
		expect(formatCount(1, "member")).toBe("1 member")
		expect(formatCount(1284, "member", "members", "en-US")).toBe("1,284 members")
		expect(formatCount(1, "reply", "replies")).toBe("1 reply")
		expect(formatCount(2, "reply", "replies")).toBe("2 replies")
	})

	it("formats the number in the reader's locale", () => {
		expect(formatCount(1284, "member", "members", "de-DE")).toBe("1.284 members")
	})

	it("never prints NaN", () => {
		expect(formatNumber(Number.NaN)).toBe("—")
	})
})

describe("initials", () => {
	it.each([
		["Ada Lovelace", "AL"],
		["Christopher Alexander Montgomery III", "CM"],
		["Aleksandra Wiśniewska-Kowalczyk", "AW"],
		["Ólafur Darri Ólafsson", "ÓÓ"],
		["dana", "D"],
		["Jo", "J"],
		["王秀英", "王"],
		["🦊 Fox", "F"],
		["  Sam   Lee ", "SL"],
		["María José de la Cruz y Fernández", "MF"],
		["", ""],
	])("%s → %s", (name, expected) => {
		expect(initials(name)).toBe(expected)
	})

	it("keeps a whole emoji when the name is only an emoji", () => {
		expect(initials("👩🏽‍💻")).toBe("👩🏽‍💻")
	})
})

describe("middleTruncate", () => {
	it("keeps the end of a file name, extension included", () => {
		const name = "Q3 Board Deck — FINAL (revised) v12 [approved by legal].pdf"
		const short = middleTruncate(name, 32)
		expect(Array.from(short).length).toBeLessThanOrEqual(32)
		expect(short.startsWith("Q3 Board")).toBe(true)
		expect(short.endsWith("legal].pdf")).toBe(true)
		expect(short).toContain("…")
	})

	it("leaves short text alone", () => {
		expect(middleTruncate("notes.md", 32)).toBe("notes.md")
	})
})

describe("relativeTime", () => {
	const now = "2026-12-01T12:00:00Z"
	const format = { locale: "en-US", timeZone: "UTC" }

	it("is relative within a week", () => {
		expect(relativeTime("2026-12-01T10:00:00Z", now, format)).toBe("2 hours ago")
		expect(relativeTime("2026-11-28T12:00:00Z", now, format)).toBe("3 days ago")
		expect(relativeTime("2026-12-03T12:00:00Z", now, format)).toBe("in 2 days")
	})

	it("turns into a date from a week away", () => {
		expect(relativeTime("2026-11-03T12:00:00Z", now, format)).toBe("Nov 3")
		expect(relativeTime("2024-11-03T12:00:00Z", now, format)).toBe("Nov 3, 2024")
	})
})
