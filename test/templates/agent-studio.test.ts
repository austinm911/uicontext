import { Effect, Layer, Stream } from "effect"
import { describe, expect, it } from "vitest"
import { checksSummary } from "../../src/kit/Checks.ts"
import { changeCount } from "../../src/kit/DiffStat.ts"
import { toolCallSummary } from "../../src/kit/ToolCallGroup.ts"
import { rowOf } from "../../src/templates/agent-studio/App.ts"
import { turnFiles } from "../../src/templates/agent-studio/components/Conversation.ts"
import { diffSize, statusOf, type Workspace } from "../../src/templates/agent-studio/domain/Workspace.ts"
import { branchFor } from "../../src/templates/agent-studio/services/seed.ts"
import { Workspaces, WorkspacesFixture } from "../../src/templates/agent-studio/services/Workspaces.ts"
import { SampleLatency } from "../../src/templates/shared/sample.ts"

// The agent studio's sample runner: what a backend must do for the template to work. With no
// latency the runner's background work settles at once, so each check waits for the state it needs.

const run = <A, E>(effect: Effect.Effect<A, E, Workspaces>, latency = 0, fixture: "sample" | "worst" | "empty" = "sample") =>
	Effect.runPromise(Effect.scoped(effect.pipe(Effect.provide(Workspaces.sample.pipe(Layer.provide(Layer.mergeAll(Layer.succeed(SampleLatency, latency), Layer.succeed(WorkspacesFixture, fixture))))))))

const until = (id: string, done: (w: Workspace) => boolean) => Effect.gen(function* () {
	const ws = yield* Workspaces
	const found = yield* Effect.scoped(ws.watch(id).pipe(Stream.filter(done), Stream.runHead))
	return found._tag === "Some" ? found.value : undefined
})
const reasonOf = (error: { readonly _tag: string }) => ("reason" in error ? error.reason : error._tag)
const idle = (w: Workspace) => w.turns.at(-1)?.state !== "running" && w.setup.every((s) => s.state === "done")

describe("agent studio: sample Workspaces service", () => {
	it("starts the stress case with sixty workspaces, a long repository and huge counts, and an empty studio with none", async () => {
		await run(Effect.gen(function* () {
			const ws = yield* Workspaces
			const all = yield* Stream.runHead(ws.list).pipe(Effect.map((o) => (o._tag === "Some" ? o.value : [])))
			expect(all.length).toBe(60)
			expect(all[0]!.title.length).toBeGreaterThan(120)
			expect(all.map((w) => w.title)).toEqual(expect.arrayContaining(["x", "Untitled"]))
			expect((yield* ws.repos).some((r) => r.name.length > 50)).toBe(true)
		}), 0, "worst")
		await run(Effect.gen(function* () {
			const all = yield* Stream.runHead((yield* Workspaces).list).pipe(Effect.map((o) => (o._tag === "Some" ? o.value : [])))
			expect(all).toEqual([])
		}), 0, "empty")
	})

	it("starts with six workspaces across two repositories, each in a believable state", () =>
		run(Effect.gen(function* () {
			const ws = yield* Workspaces
			const all = yield* Stream.runHead(ws.list).pipe(Effect.map((o) => (o._tag === "Some" ? o.value : [])))
			expect(new Set(all.map((w) => w.repo))).toEqual(new Set(["fieldwork/web", "fieldwork/api"]))
			const status = Object.fromEntries(all.map((w) => [w.id, statusOf(w)]))
			expect(status["audit-export"]).toBe("waiting")
			expect(status["invoices-paging"]).toBe("failed")
			expect(status["webhook-retries"]).toBe("ready")
			expect(status["date-picker-zone"]).toBe("merged")
		})))

	it("creates a workspace: worktree setup, then the agent edits, tests and reports", () =>
		run(Effect.gen(function* () {
			const ws = yield* Workspaces
			const created = yield* ws.create({ repo: "fieldwork/api", base: "main", task: "Add a health check for the queue", model: "quill-4", effort: "medium", mode: "code" })
			expect(created.branch).toBe("rohan/add-health-check-queue")
			expect(statusOf(created)).toBe("setup")
			const done = (yield* until(created.id, idle))!
			expect(done.setup.every((s) => s.state === "done")).toBe(true)
			expect(done.files.filter((f) => f.before !== f.after).map((f) => f.path)).toEqual(["src/routes/index.ts", "test/add-health-check-queue.test.ts"])
			expect(done.unread).toBe(true)
			// the card and the footer count what the diff shows
			const turn = done.turns.at(-1)!
			const fromCalls = turnFiles(turn).reduce((s, f) => s + f.additions + f.deletions, 0)
			const fromDiff = diffSize(done)
			expect(fromCalls).toBe(fromDiff.additions + fromDiff.deletions)
		})))

	it("refuses a workspace with no task, and an unknown base branch", () =>
		run(Effect.gen(function* () {
			const ws = yield* Workspaces
			const empty = yield* Effect.flip(ws.create({ repo: "fieldwork/web", base: "main", task: "  ", model: "quill-4", effort: "low", mode: "code" }))
			expect(empty.reason).toBe("Say what the agent should work on.")
			const branch = yield* Effect.flip(ws.create({ repo: "fieldwork/web", base: "nope", task: "x", model: "quill-4", effort: "low", mode: "code" }))
			expect(branch.reason).toContain("isn’t a branch")
		})))

	it("Ask mode reads and answers without changing a file", () =>
		run(Effect.gen(function* () {
			const ws = yield* Workspaces
			yield* ws.send({ id: "reminders-twice", text: "Where is the receipt key built?", mode: "ask", model: "quill-4", effort: "low" })
			const done = (yield* until("reminders-twice", (w) => w.turns.length === 2 && idle(w)))!
			expect(done.files).toEqual([])
			expect(done.turns.at(-1)?.items.some((i) => i._tag === "Tools" && i.calls.every((c) => c.kind === "read" || c.kind === "search"))).toBe(true)
		})))

	it("sends review comments: the agent edits each line and answers each thread, then the checks run again", () =>
		run(Effect.gen(function* () {
			const ws = yield* Workspaces
			yield* ws.addComment({ id: "webhook-retries", path: "src/webhooks/send.ts", side: "after", line: 5, body: "Log each retry" })
			const review = yield* ws.sendReview("webhook-retries")
			expect(review.comments[0]?.state).toBe("sent")
			const done = (yield* until("webhook-retries", (w) => w.comments.every((c) => c.state === "addressed") && idle(w)))!
			expect(done.comments[0]?.reply).toContain("line 5")
			expect(done.files.find((f) => f.path === "src/webhooks/send.ts")?.after).toContain("// Log each retry")
			expect(done.turns.at(-1)?.comments).toBe(1)
			// nothing left to send
			expect(reasonOf(yield* Effect.flip(ws.sendReview("webhook-retries")))).toBe("Write a comment on a line first.")
		})))

	it("answers the approval, then the agent finishes the turn", () =>
		run(Effect.gen(function* () {
			const ws = yield* Workspaces
			yield* ws.answerGate({ id: "audit-export", approve: true })
			const done = (yield* until("audit-export", idle))!
			expect(done.gate).toBeNull()
			expect(done.terminal.some((t) => t.command?.includes("db:migrate --to 0042"))).toBe(true)
			expect(reasonOf(yield* Effect.flip(ws.answerGate({ id: "audit-export", approve: true })))).toBe("The agent isn’t waiting on an answer.")
		})))

	it("fixes a failing check, and the checks pass", () =>
		run(Effect.gen(function* () {
			const ws = yield* Workspaces
			// merge is refused while a required check fails
			expect(reasonOf(yield* Effect.flip(ws.merge("invoices-paging")))).toBe("A required check failed. Fix it before merging.")
			yield* ws.fixChecks("invoices-paging")
			const green = (yield* until("invoices-paging", (w) => idle(w) && checksSummary(w.pullRequest?.checks ?? []).state === "passed"))!
			expect(statusOf(green)).toBe("ready")
		})))

	it("merging one branch leaves another of the repository behind, in conflict where both changed a file; the agent resolves it", () =>
		run(Effect.gen(function* () {
			const ws = yield* Workspaces
			yield* ws.answerGate({ id: "audit-export", approve: true })
			yield* until("audit-export", idle)
			const merged = yield* ws.merge("webhook-retries")
			expect(merged.pullRequest?.state).toBe("merged")
			const audit = (yield* until("audit-export", (w) => w.conflicts.length > 0))!
			expect(audit.conflicts).toEqual(["src/config.ts"])
			expect(statusOf(audit)).toBe("conflicts")
			yield* ws.updateBranch("audit-export")
			const resolved = (yield* until("audit-export", (w) => idle(w) && w.conflicts.length === 0))!
			expect(resolved.behind).toBe(0)
			expect(resolved.files.find((f) => f.path === "src/config.ts")?.after).toContain("webhookAttempts")
		})))

	it("opens a pull request whose checks run, and auto-merge merges it once they pass", () =>
		run(Effect.gen(function* () {
			const ws = yield* Workspaces
			yield* until("dark-mode", idle)
			yield* ws.createPullRequest("dark-mode")
			yield* until("dark-mode", (w) => w.pullRequest !== null)
			yield* ws.setAutoMerge({ id: "dark-mode", on: true })
			const merged = (yield* until("dark-mode", (w) => w.pullRequest?.state === "merged"))!
			expect(statusOf(merged)).toBe("merged")
		})))

	it("queues a message sent while the agent works, and stops on request", () =>
		run(Effect.gen(function* () {
			const ws = yield* Workspaces
			const created = yield* ws.create({ repo: "fieldwork/web", base: "main", task: "Tidy the header", model: "quill-4", effort: "low", mode: "code" })
			const queued = yield* ws.send({ id: created.id, text: "Also the footer", mode: "code", model: "quill-4", effort: "low" })
			expect(queued.queued).toEqual(["Also the footer"])
			const both = (yield* until(created.id, (w) => w.turns.length === 2 && idle(w)))!
			expect(both.turns[1]?.prompt).toBe("Also the footer")
			expect(reasonOf(yield* Effect.flip(ws.stop(created.id)))).toBe("The agent isn’t working right now.")
		}), 5))
})

describe("agent studio: words and rows", () => {
	it("names a branch from the task, without filler words, and never twice", () => {
		expect(branchFor("Add CSV export to the invoices table", [])).toBe("rohan/add-csv-export-invoices")
		expect(branchFor("Add CSV export to the invoices table", ["rohan/add-csv-export-invoices"])).toBe("rohan/add-csv-export-invoices-2")
		expect(branchFor("!!!", [])).toBe("rohan/task")
	})

	it("folds tool calls into one sentence by kind", () => {
		const call = (kind: "read" | "edit" | "run" | "search", n: number) => Array.from({ length: n }, (_, i) => ({ id: `${kind}${i}`, kind, target: "x", status: "succeeded" as const }))
		expect(toolCallSummary([...call("read", 4), ...call("search", 1), ...call("edit", 2), ...call("run", 1)])).toBe("Read 4 files, searched once, edited 2 files, ran 1 command")
	})

	it("counts lines added and removed", () => {
		expect(changeCount("a\nb\n", "a\nc\nd\n")).toEqual({ additions: 2, deletions: 1 })
	})

	it("a running workspace's row says what the agent is doing", () =>
		run(Effect.gen(function* () {
			const ws = yield* Workspaces
			const created = yield* ws.create({ repo: "fieldwork/web", base: "main", task: "Speed up search", model: "quill-4", effort: "low", mode: "code" })
			const row = rowOf(created, created.createdAt)
			expect(row.status).toBe("setup")
			expect(row.age).toBe("now")
		})))
})
