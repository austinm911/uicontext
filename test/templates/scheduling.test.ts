import { Effect, Layer } from "effect"
import { describe, expect, it } from "vitest"
import { computeSlots } from "../../src/schedule/Availability.ts"
import { draftOf, draftProblems, eventFromDraft, recurrenceOf } from "../../src/schedule/EventDetails.ts"
import { expandEvents, millis, moveOccurrence, removeOccurrence } from "../../src/schedule/Events.ts"
import { agendaDays } from "../../src/schedule/Agenda.ts"
import { monthRecords, movedToDay } from "../../src/schedule/Month.ts"
import { SchedulingRoute } from "../../src/templates/scheduling/routes.ts"
import { Scheduling, SchedulingFixture } from "../../src/templates/scheduling/services/Scheduling.ts"
import { busyOf } from "../../src/templates/scheduling/pages/book/BookPage.ts"
import { SampleLatency } from "../../src/templates/shared/sample.ts"

// The scheduling template's sample service, as a backend must behave for the pages to work, and the
// pure pieces the pages lean on: drafts, a month's records, the agenda's days.

const run = <A, E>(effect: Effect.Effect<A, E, Scheduling>, fixture: "sample" | "worst" | "empty" = "sample") =>
	Effect.runPromise(effect.pipe(Effect.provide(Scheduling.sample.pipe(Layer.provide(Layer.mergeAll(Layer.succeed(SampleLatency, 0), Layer.succeed(SchedulingFixture, fixture)))))))

const NY = "America/New_York"

describe("scheduling: sample service", () => {
	it("moves one occurrence of a repeat, the following or all, and undoes each", () =>
		run(Effect.gen(function* () {
			const s = yield* Scheduling
			const standup = (yield* s.events).find((e) => e.id === "standup")!
			const week = expandEvents([standup], new Date(Date.now() - 3 * 86_400_000).toISOString(), new Date(Date.now() + 10 * 86_400_000).toISOString())
			const one = week[2]!
			const later = { start: new Date(millis(one.start) + 3_600_000).toISOString(), end: new Date(millis(one.end) + 3_600_000).toISOString() }
			const moveKey = yield* s.moveOccurrence(one.id, later.start, later.end, "this")
			const moved = expandEvents(yield* s.events, week[0]!.start, new Date(millis(week.at(-1)!.end) + 1).toISOString()).filter((o) => o.event === "standup")
			expect(moved.find((o) => o.id === one.id)?.start).toBe(later.start)
			// the others stay put
			expect(moved.filter((o) => o.id !== one.id).map((o) => o.start)).toEqual(week.filter((o) => o.id !== one.id).map((o) => o.start))
			const removeKey = yield* s.removeOccurrence(week[3]!.id, "this")
			expect(expandEvents(yield* s.events, week[0]!.start, week.at(-1)!.end).some((o) => o.id === week[3]!.id)).toBe(false)
			yield* s.undo(removeKey)
			expect(expandEvents(yield* s.events, week[0]!.start, week.at(-1)!.end).some((o) => o.id === week[3]!.id)).toBe(true)
			yield* s.undo(moveKey)
			expect(yield* s.events).toContainEqual(standup)
			// this and following: the series stops, a new one carries on an hour later; Undo puts back one series
			const followKey = yield* s.moveOccurrence(one.id, later.start, later.end, "following")
			const split = (yield* s.events).filter((e) => e.title === "Stand-up")
			expect(split.length).toBe(2)
			expect(split.find((e) => e.id === "standup")?.repeat?.until).toBeDefined()
			yield* s.undo(followKey)
			expect((yield* s.events).filter((e) => e.title === "Stand-up")).toEqual([standup])
			// all of them, deleted, then back
			const goneKey = yield* s.removeOccurrence(one.id, "all")
			expect((yield* s.events).some((e) => e.id === "standup")).toBe(false)
			yield* s.undo(goneKey)
			expect((yield* s.events).some((e) => e.id === "standup")).toBe(true)
		})))

	it("refuses to move someone else's event, and an end before the start", () =>
		run(Effect.gen(function* () {
			const s = yield* Scheduling
			const retro = (yield* s.events).find((e) => e.id === "retro")!
			expect(yield* Effect.flip(s.moveOccurrence("retro", retro.start, retro.end, "this"))).toMatchObject({ _tag: "SchedulingRefused", reason: "Owned by Priya" })
			const review = (yield* s.events).find((e) => e.id === "review")!
			expect(yield* Effect.flip(s.moveOccurrence("review", review.end, review.start, "this"))).toMatchObject({ reason: "An event ends after it starts." })
		})))

	it("books an open time, puts it on the host's calendar, and refuses the same time twice", () =>
		run(Effect.gen(function* () {
			const s = yield* Scheduling
			const type = (yield* s.types).find((t) => t.id === "intro")!
			const availability = (yield* s.availability)["esther"]!
			const events = yield* s.events
			const now = new Date().toISOString()
			const slots = computeSlots({ availability, duration: 30, busy: busyOf(events, "esther", now), now, from: new Date(Date.now() + 86_400_000).toISOString().slice(0, 10), to: new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10), zone: "Europe/Berlin" })
			const slot = slots[0]!
			const details = { name: "Lena Fischer", email: "lena@fischer.example", notes: "", guests: [] }
			const booking = yield* s.book({ type: type.id, start: slot.start, end: slot.end, timeZone: "Europe/Berlin", details })
			expect(booking).toMatchObject({ status: "confirmed", host: "esther" })
			expect((yield* s.events).find((e) => e.id === booking.event)?.title).toBe("Intro call with Lena Fischer")
			expect(yield* Effect.flip(s.book({ type: type.id, start: slot.start, end: slot.end, timeZone: "Europe/Berlin", details }))).toMatchObject({ reason: "Someone just took that time. Pick another." })
			// a length the page doesn't offer is refused too
			expect(yield* Effect.flip(s.book({ type: type.id, start: slots[3]!.start, end: new Date(millis(slots[3]!.start) + 20 * 60_000).toISOString(), timeZone: NY, details }))).toMatchObject({ reason: "Someone just took that time. Pick another." })
			// moving it frees its own time; cancelling takes it off the calendar, once
			const next = slots.find((x) => millis(x.start) > millis(slot.end) + 3_600_000)!
			const moved = yield* s.reschedule(booking.id, next.start, next.end, "Conflict")
			expect([moved.start, moved.sequence, moved.reason]).toEqual([next.start, 1, "Conflict"])
			yield* s.cancel(booking.id, "")
			expect((yield* s.events).some((e) => e.id === booking.event)).toBe(false)
			expect(yield* Effect.flip(s.cancel(booking.id, ""))).toMatchObject({ reason: "This booking is already cancelled." })
			expect(yield* Effect.flip(s.reschedule(booking.id, next.start, next.end, ""))).toMatchObject({ reason: "This booking was cancelled. Book a new time instead." })
		})))

	it("refuses a paused page and a taken link", () =>
		run(Effect.gen(function* () {
			const s = yield* Scheduling
			const paused = (yield* s.types).find((t) => !t.active)!
			const at = new Date(Date.now() + 3 * 86_400_000).toISOString()
			expect(yield* Effect.flip(s.book({ type: paused.id, start: at, end: at, timeZone: NY, details: { name: "A", email: "a@b.example", notes: "", guests: [] } }))).toMatchObject({ reason: "This page isn't taking bookings right now." })
			const intro = (yield* s.types).find((t) => t.id === "intro")!
			expect(yield* Effect.flip(s.saveType({ ...intro, id: "", slug: "demo" }))).toMatchObject({ reason: "You already have a page at /demo." })
			expect(yield* Effect.flip(s.saveType({ ...intro, slug: "Intro Call!" }))).toMatchObject({ reason: "Use letters, numbers and dashes in the link." })
		})))

	it("refuses hours that overlap", () =>
		run(Effect.gen(function* () {
			const s = yield* Scheduling
			const mine = (yield* s.availability)["esther"]!
			const bad = { ...mine, weekly: mine.weekly.map((r, d) => (d === 1 ? [{ start: 540, end: 720 }, { start: 700, end: 800 }] : r)) }
			expect(yield* Effect.flip(s.setAvailability("esther", bad))).toMatchObject({ reason: "Fix the hours first: These hours overlap." })
		})))

	it("holds the worst case: thirty events today and one past midnight; and an empty team", async () => {
		const worst = await run(Effect.flatMap(Scheduling, (s) => s.events), "worst")
		expect(worst.filter((e) => e.id.startsWith("crowd-")).length).toBe(30)
		expect(worst.some((e) => e.id === "late")).toBe(true)
		const empty = await run(Effect.flatMap(Scheduling, (s) => Effect.all([s.events, s.types, s.bookings])), "empty")
		expect(empty.map((list) => list.length)).toEqual([0, 0, 0])
	})
})

describe("scheduling: editor drafts, months and the agenda", () => {
	const event = { id: "e", title: "Review", start: "2026-12-07T15:00:00.000Z", end: "2026-12-07T16:00:00.000Z", timeZone: NY, guests: [{ id: "esther", name: "Esther", email: "esther@x.example", organizer: true }] }

	it("round-trips an event through a draft, and says what's wrong with one", () => {
		const draft = draftOf(event)
		expect([draft.start, draft.end, draft.repeat]).toEqual(["2026-12-07T10:00", "2026-12-07T11:00", "none"])
		const weekly = { ...draft, repeat: "custom" as const, freq: "weekly" as const, byDay: [1, 3], interval: 2, ends: "after" as const, count: 6 }
		expect(recurrenceOf(weekly)).toEqual({ freq: "weekly", interval: 2, byDay: [1, 3], count: 6 })
		const saved = eventFromDraft({ ...weekly, guests: ["sam@x.example"] }, event, [])
		expect(saved).toMatchObject({ start: event.start, end: event.end, repeat: { freq: "weekly", interval: 2, byDay: [1, 3], count: 6 } })
		// the organizer stays, and a new guest is waiting for an answer
		expect(saved.guests?.map((g) => [g.email, g.response])).toEqual([["esther@x.example", undefined], ["sam@x.example", "pending"]])
		expect(draftProblems({ ...draft, title: " ", end: draft.start, video: "meet.example.com" })).toEqual({ title: "Add a title.", end: "End after the start.", video: "Use a link that starts with https://." })
	})

	it("dates a month's records by their start in the reader's zone, and moves one by a drop", () => {
		const late = { id: "late", event: "late", title: "Late", start: "2026-12-08T04:30:00.000Z", end: "2026-12-08T05:30:00.000Z" }
		const { records } = monthRecords([late], NY)
		expect(records[0]?.values["start"]).toBe("2026-12-07T23:30")
		expect(movedToDay(late, "2026-12-09T23:30", NY)).toEqual({ start: "2026-12-10T04:30:00.000Z", end: "2026-12-10T05:30:00.000Z" })
	})

	it("lists an event over midnight under both days, and a trip on each of its days", () => {
		const days = agendaDays([
			{ id: "late", event: "late", title: "Late", start: "2026-12-08T04:00:00.000Z", end: "2026-12-08T07:00:00.000Z" },
			{ id: "trip", event: "trip", title: "Trip", start: "2026-12-08", end: "2026-12-09", allDay: true },
		], "2026-12-07", 4, NY)
		expect(days.map((d) => [d.day, d.entries.map((e) => `${e.occurrence.id}${e.part === null ? "" : ` (${e.part})`}`)])).toEqual([
			["2026-12-07", ["late"]],
			["2026-12-08", ["trip (Day 1 of 2)", "late (Continues)"]],
			["2026-12-09", ["trip (Day 2 of 2)"]],
		])
	})

	it("keeps moved and removed occurrences apart from the series", () => {
		const series = [{ ...event, repeat: { freq: "daily" as const } }]
		const moved = moveOccurrence(series, "e:2026-12-08", "2026-12-08T18:00:00.000Z", "2026-12-08T19:00:00.000Z")
		expect(moved[0]?.moved).toEqual([{ date: "2026-12-08", start: "2026-12-08T18:00:00.000Z", end: "2026-12-08T19:00:00.000Z" }])
		// back where the repeat puts it, the move is forgotten
		expect(moveOccurrence(moved, "e:2026-12-08", "2026-12-08T15:00:00.000Z", "2026-12-08T16:00:00.000Z")[0]?.moved).toEqual([])
		expect(removeOccurrence(series, "e:2026-12-09")[0]?.skipped).toEqual(["2026-12-09"])
	})

	it("parses every route it prints", () => {
		for (const route of [SchedulingRoute.Calendar(), SchedulingRoute.FindTime(), SchedulingRoute.Book({ params: { host: "esther", type: "intro" } }), SchedulingRoute.Cancel({ params: { id: "b1" } })]) {
			expect(SchedulingRoute.parse(SchedulingRoute.print(route))._tag).toBe("Some")
		}
	})
})
