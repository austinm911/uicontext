import { Effect, Layer, Stream } from "effect"
import { describe, expect, it } from "vitest"
import { formatAge, formatStamp } from "../../src/domain/Time.ts"
import { splitMentions } from "../../src/kit/Messaging.ts"
import { possessive, scheduleFrom } from "../../src/templates/bot-console/domain/Agent.ts"
import { BotConsoleRoute, panelOf, routineHref } from "../../src/templates/bot-console/routes.ts"
import { Agents, routineName } from "../../src/templates/bot-console/services/Agents.ts"
import { SampleLatency } from "../../src/templates/shared/sample.ts"

// The bot console's sample service: what a backend must do for the template to work, checked
// against the in-memory implementation, plus the words and times its screens show.

const run = <A, E>(effect: Effect.Effect<A, E, Agents>) =>
	Effect.runPromise(effect.pipe(Effect.provide(Agents.sample), Effect.provide(Layer.succeed(SampleLatency, 0))))

const settled = (agents: Agents["Service"], agent: string) =>
	agents.session(agent).pipe(Stream.filter((s) => !s.running), Stream.runHead, Effect.map((head) => (head._tag === "Some" ? head.value : undefined)))

describe("bot console: sample Agents service", () => {
	it("lists eleven agents, newest first, with status lines", () =>
		run(Effect.gen(function* () {
			const agents = yield* Agents
			const list = (yield* Stream.runHead(agents.agents)).pipe((head) => (head._tag === "Some" ? head.value : []))
			expect(list).toHaveLength(11)
			expect(list[0]?.id).toBe("chief")
			expect(list.find((a) => a.id === "recruiting")?.unread).toBe(true)
		})))

	it("makes a routine when a message names a schedule", () =>
		run(Effect.gen(function* () {
			const agents = yield* Agents
			yield* agents.send("chief", "Send me the pipeline numbers every weekday at 9", [])
			const session = yield* settled(agents, "chief")
			expect(session?.entries.some((e) => e._tag === "Event" && e.text === "Created routine" && e.subject === "Send me the pipeline numbers")).toBe(true)
			const routines = (yield* Stream.runHead(agents.routines("chief"))).pipe((head) => (head._tag === "Some" ? head.value : []))
			expect(routines.at(-1)).toMatchObject({ name: "Send me the pipeline numbers", schedules: ["Weekdays at 9:00 AM"], active: true })
		})))

	it("asks another agent when one is mentioned, and passes on its answer", () =>
		run(Effect.gen(function* () {
			const agents = yield* Agents
			yield* agents.send("chief", "@Calendar when am I free?", ["calendar"])
			const session = yield* settled(agents, "chief")
			expect(session?.entries.some((e) => e._tag === "Event" && e.subject === "Calendar")).toBe(true)
			expect(session?.entries.at(-1)).toMatchObject({ _tag: "Reply", text: expect.stringContaining("Calendar says") })
			const other = yield* settled(agents, "calendar")
			expect(other?.entries.some((e) => e._tag === "Event" && e.text === "Message from")).toBe(true)
		})))

	it("waits for the person to sign in before it goes on", () =>
		run(Effect.gen(function* () {
			const agents = yield* Agents
			yield* agents.send("bills", "Pay this week's invoices", [])
			const offered = yield* agents.session("bills").pipe(Stream.filter((s) => s.screen.control === "offered"), Stream.runHead)
			expect(offered._tag).toBe("Some")
			yield* agents.control("bills", "person")
			yield* agents.control("bills", "agent")
			const session = yield* settled(agents, "bills")
			const card = session?.entries.find((e) => e._tag === "Action")
			expect(card).toMatchObject({ title: "Pay 3 invoices due Friday", state: { _tag: "Pending" } })
			yield* agents.answer("bills", card!.id, "pay")
			expect((yield* Effect.flip(agents.answer("bills", card!.id, "pay")))._tag).toBe("AgentRefused")
		})))

	it("answers what was asked: an errand ends in a card, a question in an answer, anything else in one question back", () =>
		run(Effect.gen(function* () {
			const agents = yield* Agents
			const last = (agent: string, tag: "Reply" | "Action") => settled(agents, agent).pipe(Effect.map((s) => [...(s?.entries ?? [])].reverse().find((e) => e._tag === tag)))

			yield* agents.send("chief", "Book a table for 4 at 7 tonight near the office", [])
			const table = yield* last("chief", "Action")
			expect(table).toMatchObject({ _tag: "Action", title: "Book Osteria Nove · 7:00 PM · 4 people" })
			expect(yield* last("chief", "Reply")).toMatchObject({ text: expect.stringContaining("table for 4 at 7:00 PM") })
			yield* agents.answer("chief", table!.id, "book")
			expect(yield* last("chief", "Reply")).toMatchObject({ text: expect.stringContaining("Booked.") })

			yield* agents.send("calendar", "Am I free Thursday afternoon?", [])
			expect(yield* last("calendar", "Reply")).toMatchObject({ text: expect.stringContaining("Thursday from 2:00 to 3:30 PM") })

			yield* agents.send("chief", "When does my Lisbon flight leave?", [])
			expect(yield* last("chief", "Reply")).toMatchObject({ text: expect.stringContaining("That's Travel's job") })

			yield* agents.send("homes", "Sort out the parking permit", [])
			expect(yield* last("homes", "Reply")).toMatchObject({ text: "Got it: you'd like me to sort out the parking permit. One question before I start: when do you need it by?" })

			yield* agents.send("support", "Email Marcus that the login fix ships Wednesday", [])
			expect(yield* last("support", "Action")).toMatchObject({ title: "Email Marcus", fields: [{ label: "To", value: "marcus@harborpine.example" }, expect.anything()] })
		})))

	it("refuses a second message while one runs, a duplicate agent name, and a schedule without a time", () =>
		run(Effect.gen(function* () {
			const agents = yield* Agents
			yield* agents.send("travel", "Watch Lisbon fares", []).pipe(Effect.provideService(SampleLatency, 30))
			expect((yield* Effect.flip(agents.send("travel", "And Porto?", [])))._tag).toBe("AgentRefused")
			yield* agents.stop("travel")
			expect((yield* Effect.flip(agents.create({ name: " inbox ", persona: { shape: "circle", color: "blue" } })))).toMatchObject({ reason: "You already have an agent called inbox." })
			expect((yield* Effect.flip(agents.saveRoutine("chief", "briefing", { name: "Briefing", instruction: "Brief me.", schedules: ["Fridays"] })))._tag).toBe("AgentRefused")
		})))
})

describe("bot console: words and times", () => {
	const now = "2026-11-30T19:00:00.000Z"
	const format = { timeZone: "America/New_York", locale: "en-US" }

	it("says when an agent last spoke as a list of conversations does", () => {
		expect(formatStamp("2026-11-30T13:41:00.000Z", now, format)).toBe("8:41 AM")
		expect(formatStamp("2026-11-29T15:00:00.000Z", now, format)).toBe("Yesterday")
		expect(formatStamp("2026-11-25T15:00:00.000Z", now, format)).toBe("Wednesday")
		expect(formatStamp("2026-11-12T15:00:00.000Z", now, format)).toBe("Nov 12")
		expect(formatStamp("2025-11-12T15:00:00.000Z", now, format)).toBe("Nov 12, 2025")
	})

	it("says compact ages, then the date after four weeks", () => {
		expect(formatAge(now, now)).toBe("now")
		expect(formatAge("2026-11-30T18:40:00.000Z", now)).toBe("20m")
		expect(formatAge("2026-11-29T19:00:00.000Z", now)).toBe("1d")
		expect(formatAge("2026-11-16T19:00:00.000Z", now)).toBe("2w")
		expect(formatAge("2026-10-01T19:00:00.000Z", now, format)).toBe("Oct 1")
	})

	it("reads schedules, names routines and picks out mentions", () => {
		expect(scheduleFrom("brief me every morning")).toBe("Every day at 8:00 AM")
		expect(scheduleFrom("every weekday at 6pm")).toBe("Weekdays at 6:00 PM")
		expect(scheduleFrom("on Fridays at 4:30")).toBe("Every Friday at 4:30 PM")
		expect(scheduleFrom("thanks")).toBeUndefined()
		expect(routineName("Please check the inbox every evening at 6")).toBe("Check the inbox")
		expect(splitMentions("Ask @Inbox Triage and @Inbox", ["Inbox", "Inbox Triage"]).filter((p) => p.mention).map((p) => p.text)).toEqual(["@Inbox Triage", "@Inbox"])
		expect(possessive("Vendor Bills")).toBe("Vendor Bills'")
		expect(possessive("Inbox")).toBe("Inbox's")
	})

	it("routes each panel", () => {
		expect(routineHref("chief", "briefing")).toBe("/agents/chief/routines/briefing")
		expect(panelOf(BotConsoleRoute.Routine({ params: { agent: "chief", routine: "briefing" } }))).toEqual({ _tag: "Routine", routine: "briefing" })
		expect(panelOf(BotConsoleRoute.Agent({ params: { agent: "chief" } }))).toEqual({ _tag: "Overview" })
	})
})
