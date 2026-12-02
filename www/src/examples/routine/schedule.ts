import type { SchedulePreview } from "../../../../src/kit/Routine.ts"

// Stands in for the app's schedule parser: "every N hours" and "every day at H". A real app asks
// its server, which knows the time zone rules and the plan's limits.
const hourly = /every (\d+) hours?/iu
const daily = /every (?:day|weekday) at (\d{1,2})/iu
const start = Date.parse("2026-12-01T00:00:00Z")

export const previewOf = (text: string, timeZone: string): SchedulePreview => {
	const h = hourly.exec(text)
	if (h !== null) {
		const n = Number(h[1])
		if (n < 1) return { text, nextRuns: [], error: "Routines can run at most every hour." }
		return { text, parsed: `every ${n} h`, nextRuns: [1, 2, 3].map((i) => new Date(start + i * n * 3_600_000).toISOString()) }
	}
	const d = daily.exec(text)
	if (d !== null) {
		return {
			text,
			parsed: `${/weekday/iu.test(text) ? "Mon–Fri" : "daily"} ${d[1]!.padStart(2, "0")}:00 (${timeZone})`,
			nextRuns: [0, 1, 2].map((i) => new Date(start + (i * 24 + Number(d[1])) * 3_600_000).toISOString()),
		}
	}
	if (/minute/iu.test(text)) return { text, nextRuns: [], error: "Routines can run at most every hour." }
	return { text, nextRuns: [], error: "Try “every 2 hours” or “every weekday at 9”." }
}
