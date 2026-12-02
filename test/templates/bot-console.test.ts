import { Effect, Layer, Stream } from "effect"
import { describe, expect, it } from "vitest"
import { parseMemories } from "../../src/templates/bot-console/domain/Bot.ts"
import { screenImage } from "../../src/templates/bot-console/domain/screen.ts"
import { BotConsoleRoute, botHref } from "../../src/templates/bot-console/routes.ts"
import { Bots } from "../../src/templates/bot-console/services/Bots.ts"
import { SampleLatency } from "../../src/templates/shared/sample.ts"

// The bot console's sample service: what a backend must do for the template to work, checked
// against the in-memory implementation, plus the memory import parser and the routes.

const run = <A, E>(effect: Effect.Effect<A, E, Bots>) =>
	Effect.runPromise(effect.pipe(Effect.provide(Bots.sample), Effect.provide(Layer.succeed(SampleLatency, 0))))

describe("bot console: sample Bots service", () => {
	it("lists the bots with exactly one primary, and moves the star", () =>
		run(Effect.gen(function* () {
			const bots = yield* Bots
			const before = yield* bots.list
			expect(before.map((b) => b.id)).toEqual(["scout", "ledger", "relay"])
			expect(before.filter((b) => b.primary).map((b) => b.id)).toEqual(["scout"])
			yield* bots.makePrimary("ledger")
			expect((yield* bots.list).filter((b) => b.primary).map((b) => b.id)).toEqual(["ledger"])
			expect((yield* Effect.flip(bots.makePrimary("nobody")))._tag).toBe("BotNotFound")
		})))

	it("runs a reply: steps, then text, then done, in the live session", () =>
		run(Effect.gen(function* () {
			const bots = yield* Bots
			yield* bots.send("relay", "What's in the inbox?")
			const settled = yield* bots.session("relay").pipe(
				Stream.filter((s) => !s.running),
				Stream.runHead,
			)
			const session = settled._tag === "Some" ? settled.value : undefined
			const reply = session?.entries.at(-1)
			expect(session?.entries[0]).toMatchObject({ _tag: "Person", text: "What's in the inbox?" })
			expect(reply?._tag).toBe("Reply")
			if (reply?._tag !== "Reply") return
			expect(reply.status).toBe("succeeded")
			expect(reply.steps.map((s) => s.status)).toEqual(["succeeded", "succeeded"])
			expect(reply.text).toContain("14 open tickets")
			expect(session?.screen.url).toBe("https://support.example/inbox")
		})))

	it("refuses a second message while a reply runs, and stops it", () =>
		run(Effect.gen(function* () {
			const bots = yield* Bots
			yield* bots.send("scout", "Brief me on Kestrel Labs").pipe(Effect.provideService(SampleLatency, 50))
			const refused = yield* Effect.flip(bots.send("scout", "And Brightline?"))
			expect(refused).toMatchObject({ _tag: "BotRefused" })
			yield* bots.stop("scout")
			const head = yield* Stream.runHead(bots.session("scout"))
			const session = head._tag === "Some" ? head.value : undefined
			expect(session?.running).toBe(false)
			expect(session?.entries.at(-1)).toMatchObject({ _tag: "Reply", status: "stopped" })
		})))

	it("saves a profile and refuses an empty name; refuses purchases without a limit", () =>
		run(Effect.gen(function* () {
			const bots = yield* Bots
			const saved = yield* bots.saveProfile("relay", { name: " Relay 2 ", role: "Support", model: "balanced", instructions: "Be brief." })
			expect(saved).toMatchObject({ name: "Relay 2", model: "balanced" })
			expect((yield* Effect.flip(bots.saveProfile("relay", { name: "", role: "", model: "fast", instructions: "" })))._tag).toBe("BotRefused")
			expect((yield* bots.setPermission("relay", "browse", true)).browse).toBe(true)
			expect((yield* Effect.flip(bots.setPermission("relay", "purchases", true)))._tag).toBe("BotRefused")
		})))

	it("changes skills, routines and memory", () =>
		run(Effect.gen(function* () {
			const bots = yield* Bots
			yield* bots.changeSkill("scout", { _tag: "Accept", skill: "digest" })
			expect((yield* bots.skills("scout")).find((s) => s.id === "digest")).toMatchObject({ draft: false, enabled: true })
			yield* bots.changeSkill("scout", { _tag: "Save", skill: null, name: "Earnings calendar", description: "Upcoming results", body: "" })
			expect((yield* bots.skills("scout")).map((s) => s.name)).toContain("Earnings calendar")
			yield* bots.changeRoutine("ledger", "reminders", "resume")
			expect((yield* bots.routines("ledger")).find((r) => r.id === "reminders")?.state).toBe("active")
			yield* bots.changeRoutine("scout", "morning", "test")
			expect((yield* bots.routines("scout")).find((r) => r.id === "morning")?.lastResults.length).toBe(4)
			yield* bots.changeMemory("scout", { _tag: "Approve", entry: "k4" })
			expect((yield* bots.memory("scout")).find((e) => e.id === "k4")?.state).toBe("remembered")
			yield* bots.changeMemory("scout", { _tag: "Forget", entry: "k1" })
			expect((yield* bots.memory("scout")).some((e) => e.id === "k1")).toBe(false)
		})))

	it("imports only new memories", () =>
		run(Effect.gen(function* () {
			const bots = yield* Bots
			const added = yield* bots.importMemories("scout", ["Cite primary sources over news coverage.", "Prefers dark mode"])
			expect(added).toBe(1)
			expect((yield* bots.memory("scout")).at(-1)).toMatchObject({ text: "Prefers dark mode", group: "Imported", state: "remembered" })
		})))
})

describe("bot console: memory import parser", () => {
	it("finds one memory per line, without markers, headings or repeats, and marks known ones", () => {
		const found = parseMemories("# Export\nAbout me:\n- Likes tea\n* likes tea\n2. Works remotely\n\n[x] Cite primary sources", [{ text: "Cite primary sources" }])
		expect(found.map((c) => [c.text, c.duplicate])).toEqual([["Likes tea", false], ["Works remotely", false], ["Cite primary sources", true]])
	})
})

describe("bot console: routes and screen", () => {
	it("prints and parses every screen", () => {
		expect(BotConsoleRoute.print(BotConsoleRoute.Home())).toBe("/")
		expect(botHref("Chat", "scout")).toBe("/bots/scout")
		expect(botHref("MemoryImport", "scout")).toBe("/bots/scout/memory/import")
		for (const path of ["/bots/scout/skills", "/bots/scout/routines", "/bots/scout/memory", "/bots/scout/settings"]) {
			const parsed = BotConsoleRoute.parse(path)
			expect(parsed._tag === "Some" && BotConsoleRoute.print(parsed.value)).toBe(path)
		}
		const unknown = BotConsoleRoute.parse("/nowhere")
		expect(unknown._tag === "Some" && unknown.value._tag).toBe("NotFound")
	})

	it("draws the computer's screen as an image", () => {
		const src = screenImage({ state: "live", control: "agent", url: "https://example.com/a", page: { title: "A <title>", lines: ["one"], highlight: 0 } })
		expect(src.startsWith("data:image/svg+xml")).toBe(true)
		expect(decodeURIComponent(src)).toContain("A &lt;title&gt;")
	})
})
