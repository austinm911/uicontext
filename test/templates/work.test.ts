import { Effect, Layer, Stream } from "effect"
import { describe, expect, it } from "vitest"
import type { TaskDetail } from "../../src/templates/work/domain/Work.ts"
import { taskHref } from "../../src/templates/work/routes.ts"
import { exportOf, fileNameFor, scriptFor, titleFor } from "../../src/templates/work/services/seed.ts"
import { Work, WorkFixture } from "../../src/templates/work/services/Work.ts"
import { SampleLatency } from "../../src/templates/shared/sample.ts"

// Work's sample service: a task restates the job, stops to ask for apps set to Ask first, runs its
// plan into a file, and waits for an OK before anything goes out; access settings change what it asks.

const run = <A, E>(effect: Effect.Effect<A, E, Work>) =>
	Effect.runPromise(effect.pipe(Effect.provide(Work.sample), Effect.provide(Layer.succeed(SampleLatency, 0))))

const until = (work: Work["Service"], task: string, done: (t: TaskDetail) => boolean) =>
	work.task(task).pipe(Stream.filter(done), Stream.runHead, Effect.map((head) => (head._tag === "Some" ? head.value : undefined)))

const pendingPermission = (t: TaskDetail) => t.entries.some((e) => e._tag === "Permission" && e.state === "pending")
const pendingAsk = (t: TaskDetail) => t.entries.some((e) => e._tag === "Ask" && e.state._tag === "Pending")

describe("work: sample service", () => {
	it("lists four tasks, the invoices waiting on you, and the scheduled tasks", () =>
		run(Effect.gen(function* () {
			const work = yield* Work
			const head = yield* Stream.runHead(work.overview)
			const overview = head._tag === "Some" ? head.value : undefined
			expect(overview?.tasks.map((t) => t.id)).toEqual(["vendors", "november-invoices", "halden-forecast", "board-update"])
			expect(overview?.tasks.find((t) => t.id === "november-invoices")).toMatchObject({ state: "waiting", unread: true })
			expect(overview?.scheduled.filter((s) => !s.paused)).toHaveLength(3)
		})))

	it("runs the vendor comparison, asks to use Team chat, and makes the sheet once allowed", () =>
		run(Effect.gen(function* () {
			const work = yield* Work
			const asked = yield* until(work, "vendors", pendingPermission)
			const permission = asked?.entries.find((e) => e._tag === "Permission")
			expect(permission).toMatchObject({ apps: ["chat"] })
			expect(asked?.tabs.map((t) => t.id)).toEqual(["fernway", "quillstack", "orbitly"])
			yield* work.grant("vendors", permission!.id, true)
			const done = yield* until(work, "vendors", pendingAsk)
			expect(done?.deliverables).toMatchObject([{ name: "Vendor-Comparison.xlsx", generating: false }])
			expect(done?.progress.every((p) => p.status === "done")).toBe(true)
			expect(done?.entries.filter((e) => e._tag === "Run")).toHaveLength(2)
			expect((yield* Effect.flip(work.grant("vendors", permission!.id, true)))._tag).toBe("WorkRefused")
		})))

	it("skips the steps an app set to Never would take, and says why", () =>
		run(Effect.gen(function* () {
			const work = yield* Work
			yield* work.setAccess("chat", "never")
			const task = yield* work.start("Make a deck on Q1 hiring for the offsite", { mode: "work" })
			const done = yield* until(work, task.id, pendingAsk)
			expect(done?.entries.some((e) => e._tag === "Permission")).toBe(false)
			const receipts = done?.entries.flatMap((e) => (e._tag === "Run" ? e.receipts : [])) ?? []
			expect(receipts.find((r) => r.problem !== undefined)).toMatchObject({ problem: "Team chat is set to Never" })
		})))

	it("doesn't ask once an app is set to Always allow", () =>
		run(Effect.gen(function* () {
			const work = yield* Work
			yield* work.setAccess("chat", "always")
			const task = yield* work.start("Make a deck on Q1 hiring", { mode: "work" })
			const done = yield* until(work, task.id, pendingAsk)
			expect(done?.entries.some((e) => e._tag === "Permission")).toBe(false)
			expect(done?.deliverables[0]?.name).toBe("Q1-Hiring.pptx")
			const ask = done!.entries.find((e) => e._tag === "Ask")!
			yield* work.answer(task.id, ask.id, "approve")
			const answered = yield* until(work, task.id, (t) => t.entries.at(-1)?._tag === "Reply" && !pendingAsk(t))
			expect(answered?.entries.at(-1)).toMatchObject({ text: "Shared. Your team can comment on it now." })
		})))

	it("only answers in Ask mode, with no plan and no file", () =>
		run(Effect.gen(function* () {
			const work = yield* Work
			const task = yield* work.start("Reconcile last month's invoices", { mode: "ask" })
			const done = yield* until(work, task.id, (t) => t.entries.some((e) => e._tag === "Reply"))
			expect(done?.progress).toEqual([])
			expect(done?.deliverables).toEqual([])
		})))

	it("schedules a task from its page, and a run now starts a task", () =>
		run(Effect.gen(function* () {
			const work = yield* Work
			const scheduled = yield* work.schedule({ title: "Weekly vendors", instruction: "Compare vendors' pricing in a sheet", schedule: { repeat: "weekly", day: 5, time: "09:00" } }, "halden-forecast")
			const detail = yield* until(work, "halden-forecast", (t) => t.entries.some((e) => e._tag === "Scheduled"))
			expect(detail?.entries.at(-1)).toMatchObject({ _tag: "Scheduled", title: "Weekly vendors", sentence: "Every Friday at 9:00 AM" })
			const task = yield* work.runSchedule(scheduled.id)
			expect(task).toMatchObject({ scheduled: scheduled.id, title: "Compare vendors' pricing in a sheet" })
			expect((yield* Effect.flip(work.schedule({ title: " ", instruction: "x", schedule: { repeat: "daily", time: "09:00" } })))._tag).toBe("WorkRefused")
		})))

	it("refuses to change an app that isn't connected", () =>
		run(Effect.gen(function* () {
			const work = yield* Work
			expect((yield* Effect.flip(work.setAccess("crm", "always"))).reason).toBe("Connect CRM first.")
		})))

	it("downloads a sheet as CSV and slides as an outline", () =>
		run(Effect.gen(function* () {
			const work = yield* Work
			const sheet = yield* work.download("november-invoices-file")
			expect(sheet.name).toBe("November-Reconciliation.csv")
			expect(sheet.text.split("\r\n")[1]).toBe("7731,Marlow Freight,\"$1,240.00\",\"$2,480.00\",\"+$1,240.00\",Paid twice: one pallet billed on two invoices")
			const deck = yield* work.download("halden-forecast-file")
			expect(deck.text).toContain("## 8. $1.2M upside if governance clears by Jan 15")
		})))

	it("starts from the stress case or an empty workspace, and every listed task opens", async () => {
		const overviewOf = (fixture: "worst" | "empty") => Effect.runPromise(Effect.gen(function* () {
			const work = yield* Work
			const head = yield* Stream.runHead(work.overview)
			const overview = head._tag === "Some" ? head.value : undefined
			const first = overview?.tasks.find((t) => t.id === "w-url")
			const detail = first === undefined ? undefined : yield* Stream.runHead(work.task(first.id))
			return { overview, detail }
		}).pipe(Effect.provide(Work.sample), Effect.provide(Layer.mergeAll(Layer.succeed(SampleLatency, 0), Layer.succeed(WorkFixture, fixture)))))
		const worst = await overviewOf("worst")
		expect(worst.overview?.tasks.length).toBeGreaterThan(300)
		expect(worst.overview?.tasks.map((t) => t.title)).toContain("J")
		expect(worst.detail?._tag === "Some" ? worst.detail.value.deliverables[0]?.name : undefined).toBe("Q3 Board Deck — FINAL (revised) v12 [approved by legal].pptx")
		const empty = await overviewOf("empty")
		expect(empty.overview?.tasks).toEqual([])
		expect(empty.overview?.scheduled).toEqual([])
	})
})

describe("work: words", () => {
	it("titles a task and names its file from what was asked", () => {
		expect(titleFor("reconcile last month's invoices. thanks")).toBe("Reconcile last month's invoices")
		expect(titleFor("x".repeat(90)).length).toBeLessThanOrEqual(52)
		expect(fileNameFor("Q1 hiring for the leadership offsite")).toBe("Q1-Hiring-Leadership-Offsite")
		expect(scriptFor("Write a brief on our hiring plan").deliverable.name).toBe("Our-Hiring-Plan.docx")
		expect(exportOf({ id: "x", name: "Memo.docx", content: { _tag: "Document", pages: [{ blocks: [{ _tag: "Heading", level: 1, text: "Hi" }] }] } }).text).toBe("# Hi\n")
		expect(taskHref("vendors")).toBe("/tasks/vendors")
	})
})
