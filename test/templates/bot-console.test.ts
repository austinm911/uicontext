import { Effect, Layer, Stream } from "effect"
import { describe, expect, it } from "vitest"
import { formatStamp } from "../../src/domain/Time.ts"
import { scheduleSentence } from "../../src/kit/ScheduledTasks.ts"
import { draftFrom, mentionedIn, parseSchedule, possessive, routineName } from "../../src/templates/bot-console/domain/Bot.ts"
import { BotsRoute, panelOf, reportHref, routineHref } from "../../src/templates/bot-console/routes.ts"
import { Bots } from "../../src/templates/bot-console/services/Bots.ts"
import { SampleLatency } from "../../src/templates/shared/sample.ts"

// Bots' sample service: what a backend must do for the template to work, checked against the
// in-memory implementation, plus the words its screens read and show.

const run = <A, E>(effect: Effect.Effect<A, E, Bots>) =>
	Effect.runPromise(effect.pipe(Effect.provide(Bots.sample), Effect.provide(Layer.succeed(SampleLatency, 0))))

const first = <A>(stream: Stream.Stream<A, unknown>) => Stream.runHead(stream).pipe(Effect.map((head) => (head._tag === "Some" ? head.value : undefined)), Effect.orDie)
const settled = (bots: Bots["Service"], bot: string) => first(bots.session(bot).pipe(Stream.filter((s) => !s.running)))

describe("bots: sample service", () => {
	it("starts with six bots, one primary, each with a week of runs and reports", () =>
		run(Effect.gen(function* () {
			const bots = yield* Bots
			const list = (yield* first(bots.bots)) ?? []
			expect(list.map((b) => b.id).sort()).toEqual(["juno", "mae", "otto", "pip", "sol", "wren"])
			expect(list.filter((b) => b.primary).map((b) => b.id)).toEqual(["juno"])
			const routines = (yield* first(bots.routines)) ?? []
			const briefing = routines.find((r) => r.id === "briefing")
			expect(briefing?.runs.length).toBeGreaterThanOrEqual(7)
			const reports = (yield* first(bots.reports)) ?? []
			expect(reports.filter((r) => r.bot === "sol").length).toBeGreaterThanOrEqual(7)
			expect(routines.find((r) => r.id === "stock")?.runs.some((x) => x.status === "failed")).toBe(true)
			expect(((yield* first(bots.waiting)) ?? []).map((w) => w.bot).sort()).toEqual(["mae", "otto", "pip"])
		})))

	it("makes a bot from a draft, with its routine, and refuses a taken name", () =>
		run(Effect.gen(function* () {
			const bots = yield* Bots
			const draft = draftFrom("Every Monday at 9, check what competitors charge for 12 oz bags and post it in #pricing, called Scout")
			const bot = yield* bots.create(draft)
			expect(bot).toMatchObject({ name: "Scout", role: "Research", where: ["#pricing"] })
			const routines = (yield* first(bots.routines)) ?? []
			expect(routines.find((r) => r.bot === bot.id)?.schedules).toEqual([{ repeat: "weekly", time: "09:00", day: 1 }])
			expect((yield* Effect.flip(bots.create({ ...draft, name: " sol " }))).reason).toBe("You already have a bot called sol.")
		})))

	it("runs a routine now: running, then a report, then done", () =>
		run(Effect.gen(function* () {
			const bots = yield* Bots
			yield* bots.runRoutine("briefing")
			const routine = (yield* first(bots.routines.pipe(Stream.map((all) => all.find((r) => r.id === "briefing")), Stream.filter((r) => r?.runs[0]?.status === "succeeded"))))
			const report = routine?.runs[0]?.report
			expect(report).toBeDefined()
			const session = yield* settled(bots, "sol")
			expect(session?.entries.some((e) => e._tag === "Reply" && e.report === report)).toBe(true)
			expect(((yield* first(bots.reports)) ?? [])[0]?.id).toBe(report)
		})))

	it("follows up on a report in the same conversation", () =>
		run(Effect.gen(function* () {
			const bots = yield* Bots
			const report = ((yield* first(bots.reports)) ?? []).find((r) => r.bot === "sol")!
			yield* bots.send("sol", "Why were sales down?", [], report.id)
			const session = yield* settled(bots, "sol")
			const mine = session?.entries.find((e) => e._tag === "Person" && e.text === "Why were sales down?")
			expect(mine).toMatchObject({ about: report.id })
			expect(session?.entries.at(-1)).toMatchObject({ _tag: "Reply", status: "done" })
		})))

	it("has the primary bot hand work to the bot whose job it is, and pass on the answer", () =>
		run(Effect.gen(function* () {
			const bots = yield* Bots
			yield* bots.send("juno", "Look into what other roasters charge for a holiday blend", [])
			const juno = yield* settled(bots, "juno")
			expect(juno?.entries.some((e) => e._tag === "Event" && e.text === "Handed to" && e.subject === "Wren")).toBe(true)
			expect(juno?.entries.at(-1)).toMatchObject({ _tag: "Reply", text: expect.stringContaining("Wren's done") })
			const wren = yield* settled(bots, "wren")
			expect(wren?.entries.some((e) => e._tag === "Event" && e.text === "Asked by" && e.subject === "Juno")).toBe(true)
		})))

	it("pauses a bot: it takes no messages or runs until it's resumed", () =>
		run(Effect.gen(function* () {
			const bots = yield* Bots
			yield* bots.setPaused("otto", true)
			expect((yield* Effect.flip(bots.send("otto", "How's stock?", []))).reason).toContain("paused")
			expect((yield* Effect.flip(bots.runRoutine("stock"))).reason).toContain("paused")
			yield* bots.setPaused("otto", false)
			yield* bots.send("otto", "How's stock?", [])
			expect((yield* settled(bots, "otto"))?.entries.at(-1)).toMatchObject({ _tag: "Reply", status: "done" })
		})))

	it("brings a mentioned bot into a group, each answering in turn", () =>
		run(Effect.gen(function* () {
			const bots = yield* Bots
			yield* bots.sendGroup("holiday-blend", "@Mae any complaints about the last blend?", ["mae"])
			const session = yield* first(bots.groupSession("holiday-blend").pipe(Stream.filter((g) => g.working.length === 0 && g.entries.at(-1)?._tag === "Reply")))
			expect(session?.entries.some((e) => e._tag === "Event" && e.text === "Added" && e.subject === "Mae")).toBe(true)
			expect(session?.entries.at(-1)).toMatchObject({ _tag: "Reply", from: "mae" })
			const group = ((yield* first(bots.groups)) ?? []).find((g) => g.id === "holiday-blend")
			expect(group?.members).toContain("mae")
		})))

	it("refuses a schedule without a time", () =>
		run(Effect.gen(function* () {
			const bots = yield* Bots
			expect((yield* Effect.flip(bots.saveRoutine("briefing", { name: "Briefing", instruction: "Brief me.", schedules: ["Fridays"] }))).reason).toContain("needs a time")
		})))
})

describe("bots: words", () => {
	it("drafts a bot from one sentence", () => {
		const draft = draftFrom("Every weekday at 9, check new support tickets and post the urgent ones in #support")
		expect(draft).toMatchObject({ role: "Support triage", where: ["#support"], schedule: { repeat: "weekdays", time: "09:00" } })
		expect(draft.tools).toContain("tickets")
		expect(draft.connections).toContain("helpdesk")
		expect(draftFrom("Summarize the news, called Morning Owl").name).toBe("Morning Owl")
	})

	it("reads schedules and names routines", () => {
		expect(scheduleSentence(parseSchedule("brief me every morning")!)).toBe("Every day at 8:00 AM")
		expect(scheduleSentence(parseSchedule("every weekday at 6pm")!)).toBe("Every weekday at 6:00 PM")
		expect(scheduleSentence(parseSchedule("on Fridays at 4:30")!)).toBe("Every Friday at 4:30 PM")
		expect(parseSchedule("thanks")).toBeUndefined()
		expect(routineName("Please check the inbox every evening at 6")).toBe("Check the inbox")
		expect(mentionedIn("@Wren and @juno, look", [{ id: "wren", name: "Wren" }, { id: "juno", name: "Juno" }] as never)).toEqual(["wren", "juno"])
		expect(possessive("Otto")).toBe("Otto's")
	})

	it("says when a bot last spoke", () => {
		const format = { timeZone: "America/New_York", locale: "en-US" }
		expect(formatStamp("2026-11-30T13:41:00.000Z", "2026-11-30T19:00:00.000Z", format)).toBe("8:41 AM")
	})

	it("routes each panel and report", () => {
		expect(routineHref("sol", "briefing")).toBe("/bots/sol/routines/briefing")
		expect(reportHref("sol", "r1")).toBe("/bots/sol/reports/r1")
		expect(panelOf(BotsRoute.Routine({ params: { bot: "sol", routine: "briefing" } }))).toEqual({ _tag: "Routine", routine: "briefing" })
		expect(panelOf(BotsRoute.Bot({ params: { bot: "sol" } }))).toEqual({ _tag: "Profile" })
	})
})
