import { describe, expect, it } from "vitest"
import { type Availability, commonFreeTimes, computeSlots, intersectIntervals, mergeIntervals, rangesProblem, slotsByDay, subtractIntervals } from "../src/schedule/Availability.ts"
import { describeRecurrence, expandEvents, moveInSeries, parseRRule, recurrenceDates, removeInSeries, saveInSeries, type ScheduleEvent, toRRule } from "../src/schedule/Events.ts"
import { escapeText, foldLine, toIcs } from "../src/schedule/Ics.ts"
import { allDayBars, dayLength, instantAt, layoutDay, segmentsOfDay } from "../src/schedule/Layout.ts"

// The scheduling model: repeats, layout on a day, availability and the slots a booking page offers,
// across clock changes, overlaps, buffers and notice, and the calendar file a booking downloads.

const NY = "America/New_York"
const LONDON = "Europe/London"
const BERLIN = "Europe/Berlin"

const event = (patch: Partial<ScheduleEvent> & Pick<ScheduleEvent, "id" | "start" | "end">): ScheduleEvent => ({ title: patch.id, timeZone: NY, ...patch })

describe("schedule: repeats", () => {
	it("lists weekly days from the first, on the weekdays asked, every other week", () => {
		// 2026-12-07 is a Monday
		expect(recurrenceDates("2026-12-07", { freq: "weekly", byDay: [1, 3] }, "2026-12-20")).toEqual(["2026-12-07", "2026-12-09", "2026-12-14", "2026-12-16"])
		expect(recurrenceDates("2026-12-07", { freq: "weekly", interval: 2, byDay: [1, 5] }, "2026-12-31")).toEqual(["2026-12-07", "2026-12-11", "2026-12-21", "2026-12-25"])
		// a start mid-week leaves out the days before it in that week
		expect(recurrenceDates("2026-12-09", { freq: "weekly", byDay: [1, 3] }, "2026-12-15")).toEqual(["2026-12-09", "2026-12-14"])
	})

	it("stops at until and at count, counting from the first day", () => {
		expect(recurrenceDates("2026-12-01", { freq: "daily", until: "2026-12-03" }, "2027-01-01")).toEqual(["2026-12-01", "2026-12-02", "2026-12-03"])
		expect(recurrenceDates("2026-12-01", { freq: "daily", interval: 3, count: 3 }, "2027-01-01")).toEqual(["2026-12-01", "2026-12-04", "2026-12-07"])
	})

	it("skips months without the day, as RFC 5545 does", () => {
		expect(recurrenceDates("2027-01-31", { freq: "monthly" }, "2027-06-30")).toEqual(["2027-01-31", "2027-03-31", "2027-05-31"])
	})

	it("keeps a repeat's clock time in its zone across the spring clock change", () => {
		const standup = event({ id: "standup", start: "2027-03-12T14:00:00.000Z", end: "2027-03-12T14:15:00.000Z", repeat: { freq: "daily" } })
		const days = expandEvents([standup], "2027-03-12T00:00:00Z", "2027-03-17T00:00:00Z")
		// 9:00 in New York: 14:00 UTC before March 14, 13:00 UTC after
		expect(days.map((o) => o.start)).toEqual([
			"2027-03-12T14:00:00.000Z", "2027-03-13T14:00:00.000Z", "2027-03-14T13:00:00.000Z", "2027-03-15T13:00:00.000Z", "2027-03-16T13:00:00.000Z",
		])
		expect(days[2]).toMatchObject({ id: "standup:2027-03-14", event: "standup", date: "2027-03-14", repeats: true })
	})

	it("drops skipped days and moves an occurrence on its own", () => {
		const weekly = event({
			id: "w", start: "2026-12-07T15:00:00.000Z", end: "2026-12-07T16:00:00.000Z", repeat: { freq: "weekly" },
			skipped: ["2026-12-14"], moved: [{ date: "2026-12-21", start: "2026-12-22T15:00:00.000Z", end: "2026-12-22T16:00:00.000Z" }],
		})
		const out = expandEvents([weekly], "2026-12-01T00:00:00Z", "2026-12-31T00:00:00Z")
		expect(out.map((o) => [o.id, o.start.slice(0, 10)])).toEqual([["w:2026-12-07", "2026-12-07"], ["w:2026-12-21", "2026-12-22"], ["w:2026-12-28", "2026-12-28"]])
	})

	it("reads and writes the RRULEs it can hold, and refuses the rest", () => {
		expect(parseRRule("RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH")).toEqual({ freq: "weekly", interval: 2, byDay: [2, 4] })
		expect(parseRRule("FREQ=MONTHLY;UNTIL=20270630T000000Z")).toEqual({ freq: "monthly", until: "2027-06-30" })
		expect(parseRRule("FREQ=YEARLY")).toBeNull()
		expect(parseRRule("FREQ=MONTHLY;BYSETPOS=-1;BYDAY=FR")).toBeNull()
		expect(toRRule({ freq: "weekly", byDay: [3, 1] })).toBe("FREQ=WEEKLY;BYDAY=MO,WE")
		expect(toRRule({ freq: "daily", count: 5, interval: 2 })).toBe("FREQ=DAILY;INTERVAL=2;COUNT=5")
	})

	it("says a repeat in words", () => {
		expect(describeRecurrence({ freq: "weekly", byDay: [1, 2, 3, 4, 5] }, "2026-12-07", "en-US")).toBe("Weekly on weekdays")
		expect(describeRecurrence({ freq: "weekly", interval: 2, byDay: [3, 1] }, "2026-12-07", "en-US")).toBe("Every 2 weeks on Monday and Wednesday")
		expect(describeRecurrence({ freq: "monthly", until: "2027-03-31" }, "2026-12-15", "en-US")).toBe("Monthly on day 15, until Mar 31, 2027")
		expect(describeRecurrence({ freq: "daily", count: 1 }, "2026-12-15", "en-US")).toBe("Daily, once")
	})
})

describe("schedule: layout", () => {
	const at = (id: string, start: string, end: string) => ({ id, event: id, title: id, start, end })

	it("sets overlapping events side by side and widens one into free columns", () => {
		const day = "2026-12-07"
		const segments = segmentsOfDay([
			at("a", "2026-12-07T14:00:00Z", "2026-12-07T15:00:00Z"), // 9–10 in New York
			at("b", "2026-12-07T14:30:00Z", "2026-12-07T15:30:00Z"),
			at("c", "2026-12-07T14:30:00Z", "2026-12-07T14:45:00Z"),
			at("d", "2026-12-07T15:15:00Z", "2026-12-07T16:00:00Z"), // overlaps b only: back to column 0
			at("e", "2026-12-07T18:00:00Z", "2026-12-07T19:00:00Z"), // its own cluster
		], day, NY)
		const placed = Object.fromEntries(layoutDay(segments).map((p) => [p.occurrence.id, [p.column, p.columns, p.span]]))
		expect(placed).toEqual({ a: [0, 3, 1], b: [1, 3, 1], c: [2, 3, 1], d: [0, 3, 1], e: [0, 1, 1] })
		expect(segments.find((s) => s.occurrence.id === "a")).toMatchObject({ top: 540, bottom: 600 })
	})

	it("cuts an event over midnight into two days' pieces", () => {
		const late = at("late", "2026-12-08T04:00:00Z", "2026-12-08T07:00:00Z") // 23:00–02:00 in New York
		expect(segmentsOfDay([late], "2026-12-07", NY)[0]).toMatchObject({ top: 1380, bottom: 1440, continuesAfter: true, continuesBefore: false })
		expect(segmentsOfDay([late], "2026-12-08", NY)[0]).toMatchObject({ top: 0, bottom: 120, continuesBefore: true, continuesAfter: false })
	})

	it("knows the 23- and 25-hour days", () => {
		expect(dayLength("2027-03-14", NY)).toBe(1380)
		expect(dayLength("2026-11-01", NY)).toBe(1500)
		expect(dayLength("2026-12-07", NY)).toBe(1440)
		// a time the clocks skip moves forward; past midnight rolls into the next day
		expect(instantAt("2027-03-14", 150, NY)).toBe("2027-03-14T07:30:00.000Z")
		expect(instantAt("2026-12-07", 1440 + 30, NY)).toBe("2026-12-08T05:30:00.000Z")
	})

	it("stacks all-day bars in lanes across the shown days", () => {
		const days = ["2026-12-07", "2026-12-08", "2026-12-09"]
		const bars = allDayBars([
			{ id: "trip", event: "trip", title: "Trip", start: "2026-12-05", end: "2026-12-08", allDay: true },
			{ id: "off", event: "off", title: "Off", start: "2026-12-08", end: "2026-12-08", allDay: true },
			{ id: "conf", event: "conf", title: "Conf", start: "2026-12-09T05:00:00Z", end: "2026-12-10T05:00:00Z" },
		], days, NY)
		expect(bars.map((b) => [b.occurrence.id, b.from, b.to, b.lane, b.continuesBefore])).toEqual([["trip", 0, 1, 0, true], ["off", 1, 1, 1, false], ["conf", 2, 2, 0, false]])
	})
})

describe("schedule: availability and slots", () => {
	const weekdays = (ranges: Availability["weekly"][number]) => [[], ranges, ranges, ranges, ranges, ranges, []]
	const host = (patch: Partial<Availability> = {}): Availability => ({
		timeZone: NY, weekly: weekdays([{ start: 540, end: 720 }, { start: 780, end: 1020 }]), overrides: [], bufferBefore: 0, bufferAfter: 0, minimumNotice: 0, ...patch,
	})

	it("joins, subtracts and intersects stretches", () => {
		expect(mergeIntervals([{ start: 5, end: 8 }, { start: 1, end: 3 }, { start: 3, end: 4 }])).toEqual([{ start: 1, end: 4 }, { start: 5, end: 8 }])
		expect(subtractIntervals([{ start: 0, end: 10 }], [{ start: 2, end: 3 }, { start: 8, end: 12 }])).toEqual([{ start: 0, end: 2 }, { start: 3, end: 8 }])
		expect(intersectIntervals([{ start: 0, end: 5 }, { start: 7, end: 9 }], [{ start: 4, end: 8 }])).toEqual([{ start: 4, end: 5 }, { start: 7, end: 8 }])
	})

	it("offers each start inside the hours, skipping lunch, in the visitor's day", () => {
		const slots = computeSlots({ availability: host(), duration: 60, busy: [], now: "2026-12-01T00:00:00Z", from: "2026-12-07", to: "2026-12-07", zone: NY })
		expect(slots.map((s) => s.start.slice(11, 16))).toEqual(["14:00", "15:00", "16:00", "18:00", "19:00", "20:00", "21:00"])
	})

	it("keeps buffers clear of busy time and starts after the minimum notice", () => {
		const busy = [{ start: "2026-12-07T15:00:00Z", end: "2026-12-07T15:30:00Z" }] // 10:00–10:30
		const slots = computeSlots({ availability: host({ bufferBefore: 15, bufferAfter: 15 }), duration: 30, step: 15, busy, now: "2026-12-01T00:00:00Z", from: "2026-12-07", to: "2026-12-07", zone: NY })
		const morning = slots.map((s) => s.start.slice(11, 16)).filter((t) => t < "17:00")
		// nothing from 9:45 to 10:45 starts: the 30 minutes and the buffers would touch the busy half hour
		expect(morning).toEqual(["14:00", "14:15", "15:45", "16:00", "16:15", "16:30"])
		const soon = computeSlots({ availability: host({ minimumNotice: 120 }), duration: 60, busy: [], now: "2026-12-07T15:10:00Z", from: "2026-12-07", to: "2026-12-07", zone: NY })
		// two hours after 10:10 is 12:10; the morning ends at 12, so the first start is 13:00
		expect(soon[0]?.start).toBe("2026-12-07T18:00:00.000Z")
	})

	it("refuses a busy event that overlaps a slot, but not one that touches it", () => {
		const busy = [{ start: "2026-12-07T15:00:00Z", end: "2026-12-07T16:00:00Z" }]
		const starts = computeSlots({ availability: host(), duration: 60, busy, now: "2026-12-01T00:00:00Z", from: "2026-12-07", to: "2026-12-07", zone: NY }).map((s) => s.start.slice(11, 16))
		expect(starts.slice(0, 3)).toEqual(["14:00", "16:00", "18:00"])
	})

	it("moves a London visitor's slots an hour across the weeks the clocks change apart", () => {
		const week = (from: string, to: string) => slotsByDay(
			computeSlots({ availability: host(), duration: 60, busy: [], now: "2027-01-01T00:00:00Z", from, to, zone: LONDON }),
			LONDON,
		)
		const first = (map: ReadonlyMap<string, ReadonlyArray<{ readonly start: string }>>, day: string) => map.get(day)?.[0]?.start
		// before March 14 New York is five hours behind London; between March 14 and 28, four; then five again
		expect(first(week("2027-03-08", "2027-03-08"), "2027-03-08")).toBe("2027-03-08T14:00:00.000Z")
		expect(first(week("2027-03-15", "2027-03-15"), "2027-03-15")).toBe("2027-03-15T13:00:00.000Z")
		expect(first(week("2027-03-29", "2027-03-29"), "2027-03-29")).toBe("2027-03-29T13:00:00.000Z")
	})

	it("takes a date override, a day off, and the booking horizon", () => {
		const slots = computeSlots({
			availability: host({ overrides: [{ date: "2026-12-08", ranges: [] }, { date: "2026-12-12", ranges: [{ start: 600, end: 660 }] }], horizonDays: 10 }),
			duration: 60, busy: [], now: "2026-12-06T00:00:00Z", from: "2026-12-07", to: "2026-12-31", zone: NY,
		})
		const days = [...slotsByDay(slots, NY).keys()]
		expect(days).toEqual(["2026-12-07", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-14", "2026-12-15"])
		expect(slotsByDay(slots, NY).get("2026-12-12")?.map((s) => s.start)).toEqual(["2026-12-12T15:00:00.000Z"])
	})

	it("finds the times everyone is free, across zones", () => {
		const berlin: Availability = { ...host(), timeZone: BERLIN, weekly: weekdays([{ start: 480, end: 1080 }]) } // 8–18 in Berlin
		const ny = host({ weekly: weekdays([{ start: 540, end: 1020 }]) }) // 9–17 in New York
		const times = commonFreeTimes(
			[{ availability: berlin, busy: [] }, { availability: ny, busy: [{ start: "2026-12-07T15:00:00Z", end: "2026-12-07T16:00:00Z" }] }],
			{ duration: 30, from: "2026-12-07", to: "2026-12-07", zone: NY, now: "2026-12-01T00:00:00Z" },
		)
		// 9:00–12:00 in New York is 15:00–18:00 in Berlin; 10:00–11:00 is busy
		expect(times.map((t) => t.start.slice(11, 16))).toEqual(["14:00", "14:30", "16:00", "16:30"])
	})

	it("says what's wrong with a day's hours", () => {
		expect(rangesProblem([{ start: 540, end: 500 }])).toBe("End after the start.")
		expect(rangesProblem([{ start: 540, end: 720 }, { start: 700, end: 800 }])).toBe("These hours overlap.")
		expect(rangesProblem([{ start: 540, end: 720 }, { start: 720, end: 800 }])).toBeNull()
	})
})

describe("schedule: calendar file", () => {
	it("escapes text and folds long lines on character boundaries", () => {
		expect(escapeText("Lunch; then, a walk\\run\nback")).toBe("Lunch\\; then\\, a walk\\\\run\\nback")
		const folded = foldLine(`DESCRIPTION:${"é".repeat(60)}`)
		const lines = folded.split("\r\n")
		expect(lines.length).toBe(2)
		for (const line of lines) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
		expect(lines[1]!.startsWith(" ")).toBe(true)
		expect(lines.map((l, i) => (i === 0 ? l : l.slice(1))).join("")).toBe(`DESCRIPTION:${"é".repeat(60)}`)
	})

	it("writes a booking in UTC, and a repeat in its zone with a UTC until", () => {
		const ics = toIcs({
			uid: "b1@example.com", title: "Intro call, with Rosa", start: "2026-12-07T15:00:00Z", end: "2026-12-07T15:30:00Z",
			organizer: { name: "Rosa Tanaka", email: "rosa@example.com" }, attendees: [{ name: "Sam Lee", email: "sam@example.com" }], url: "https://meet.example.com/rosa",
		}, "2026-12-02T10:00:00Z")
		expect(ics).toContain("DTSTART:20261207T150000Z\r\nDTEND:20261207T153000Z\r\n")
		expect(ics).toContain("SUMMARY:Intro call\\, with Rosa\r\n")
		expect(ics).toContain("ORGANIZER;CN=Rosa Tanaka:mailto:rosa@example.com")
		expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true)
		const repeat = toIcs({ uid: "s", title: "Standup", start: "2026-12-07T14:00:00Z", end: "2026-12-07T14:15:00Z", timeZone: NY, repeat: { freq: "weekly", byDay: [1, 3], until: "2027-01-31" } }, "2026-12-02T10:00:00Z")
		expect(repeat).toContain("DTSTART;TZID=America/New_York:20261207T090000")
		expect(repeat).toContain("RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20270201T045959Z")
	})
})

describe("schedule: this, following or all", () => {
	// a stand-up at 9:30 in New York, Monday to Friday, from Monday Dec 7
	const standup: ScheduleEvent = { id: "s", title: "Stand-up", start: "2026-12-07T14:30:00.000Z", end: "2026-12-07T14:45:00.000Z", timeZone: NY, repeat: { freq: "weekly", byDay: [1, 2, 3, 4, 5] } }
	const all = (events: ReadonlyArray<ScheduleEvent>) => expandEvents(events, "2026-12-01T00:00:00Z", "2026-12-26T00:00:00Z")
	const wed = all([standup]).find((o) => o.date === "2026-12-09")!
	const later = { start: "2026-12-09T15:00:00.000Z", end: "2026-12-09T15:30:00.000Z" } // 10:00–10:30

	it("moves one occurrence on its own", () => {
		const after = all(moveInSeries([standup], wed, "this", later.start, later.end, "s2"))
		expect(after.find((o) => o.date === "2026-12-09")?.start).toBe(later.start)
		expect(after.find((o) => o.date === "2026-12-10")?.start).toBe("2026-12-10T14:30:00.000Z")
	})

	it("ends the series the day before and carries on from the new time", () => {
		const events = moveInSeries([standup], wed, "following", later.start, later.end, "s2")
		expect(events.find((e) => e.id === "s")?.repeat).toEqual({ freq: "weekly", byDay: [1, 2, 3, 4, 5], until: "2026-12-08" })
		const after = all(events)
		expect(after.filter((o) => o.event === "s").map((o) => o.date)).toEqual(["2026-12-07", "2026-12-08"])
		expect(after.filter((o) => o.event === "s2").slice(0, 3).map((o) => [o.date, o.start.slice(11, 16)])).toEqual([["2026-12-09", "15:00"], ["2026-12-10", "15:00"], ["2026-12-11", "15:00"]])
		// the new series lasts half an hour, as the occurrence now does
		expect(after.find((o) => o.event === "s2")?.end).toBe(later.end)
	})

	it("moves every occurrence; a day later keeps the weekdays in step, and the clock time holds in March", () => {
		const events = moveInSeries([standup], wed, "all", "2026-12-10T15:00:00.000Z", "2026-12-10T15:15:00.000Z", "s2")
		expect(events.map((e) => [e.id, e.start, e.repeat?.byDay])).toEqual([["s", "2026-12-08T15:00:00.000Z", [2, 3, 4, 5, 6]]])
		const march = expandEvents(events, "2027-03-12T00:00:00Z", "2027-03-17T00:00:00Z").map((o) => o.start.slice(11, 16))
		// Friday and Saturday before the change, Tuesday after: still 10:00 in New York
		expect(march).toEqual(["15:00", "15:00", "14:00"])
	})

	it("deletes one, the rest of the series, or all of it; following on the first day is all", () => {
		expect(all(removeInSeries([standup], wed, "this")).some((o) => o.date === "2026-12-09")).toBe(false)
		expect(all(removeInSeries([standup], wed, "following")).map((o) => o.date)).toEqual(["2026-12-07", "2026-12-08"])
		expect(removeInSeries([standup], wed, "all")).toEqual([])
		expect(removeInSeries([standup], all([standup])[0]!, "following")).toEqual([])
	})

	it("keeps a count across a split", () => {
		const ten: ScheduleEvent = { ...standup, repeat: { freq: "weekly", byDay: [1, 2, 3, 4, 5], count: 10 } }
		const events = moveInSeries([ten], all([ten]).find((o) => o.date === "2026-12-09")!, "following", later.start, later.end, "s2")
		expect(events.map((e) => e.repeat?.count)).toEqual([2, 8])
		expect(all(events).length).toBe(10)
	})

	it("saves this one as an event of its own, or the whole series with the new fields", () => {
		const next = { ...standup, title: "Stand-up (demo day)", start: later.start, end: later.end }
		const one = saveInSeries([standup], wed, "this", next, "s2")
		expect(one.find((e) => e.id === "s2")).toMatchObject({ title: "Stand-up (demo day)", start: later.start })
		expect(one.find((e) => e.id === "s2")?.repeat).toBeUndefined()
		expect(one.find((e) => e.id === "s")?.skipped).toEqual(["2026-12-09"])
		const every = saveInSeries([standup], wed, "all", { ...standup, title: "Daily sync", start: wed.start, end: wed.end }, "s2")
		expect(every).toEqual([{ ...standup, title: "Daily sync" }])
	})
})
