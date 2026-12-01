import { Schema } from "effect"
import type { Step } from "../../kit/Steps.ts"
import { TerminalEntry } from "../../kit/Shell.ts"
import { ThreadMessage } from "../../kit/Thread.ts"

export const ReviewFile = Schema.Struct({ path: Schema.String, before: Schema.String, after: Schema.String })
export const ReviewTest = Schema.Struct({ title: Schema.String, passed: Schema.Boolean, detail: Schema.String })
export const ReviewSnapshot = Schema.Struct({
	files: Schema.Array(ReviewFile), tests: Schema.Array(ReviewTest), terminal: Schema.Array(TerminalEntry),
})
export type ReviewSnapshot = typeof ReviewSnapshot.Type
export const CodingSession = Schema.Struct({
	id: Schema.String, title: Schema.String, repo: Schema.String, branch: Schema.String, revision: Schema.Number,
	state: Schema.Literals(["queued", "review", "fixing", "approving", "approved"]), snapshot: ReviewSnapshot, messages: Schema.Array(ThreadMessage),
})
export type CodingSession = typeof CodingSession.Type

export const engineer = { id: "rune", name: "Rune", agent: true }
export const owner = { id: "maya", name: "Maya Chen" }

const before = `export async function deliver(job: Reminder) {
  const key = deliveryKey(job.deliveryId)
  if (await receipts.has(key)) return

  await mail.send(render(job))
  await receipts.put(key)
}`
const draft = `export async function deliver(job: Reminder) {
  const key = deliveryKey(job.id)
  if (await receipts.has(key)) return

  await mail.send(render(job), { key })
  await receipts.put(key)
}`
const fixed = `export async function deliver(job: Reminder) {
  const key = deliveryKey(job.reminderId)
  if (await receipts.has(key)) return

  await mail.send(render(job), { key })
  await receipts.put(key)
}`
const testBefore = `it("sends a scheduled reminder", async () => {
  await deliver(reminder)
  expect(mail.count()).toBe(1)
})`
const testAfter = `${testBefore}

it("uses the same key on retry", async () => {
  await deliver(reminder)
  await deliver(retryOf(reminder))
  expect(mail.count()).toBe(1)
})`

const reminderReview = (passing: boolean): ReviewSnapshot => ({
	files: [
		{ path: "src/reminders/deliver.ts", before, after: passing ? fixed : draft },
		{ path: "test/reminders.test.ts", before: testBefore, after: testAfter },
	],
	tests: [
		{ title: "Sends a scheduled reminder", passed: true, detail: "The first attempt writes a delivery receipt." },
		{ title: "Uses the same key on retry", passed: passing, detail: passing
			? "Both attempts share the reminder key. One message is sent."
			: "Expected 1 message, received 2. A retry receives a new job ID." },
		{ title: "Skips a reminder with a receipt", passed: true, detail: "An existing receipt prevents a second send." },
	],
	terminal: [{
		id: passing ? "retry" : "initial", cwd: "~/work/notifications", command: "bun test test/reminders.test.ts", exitCode: passing ? 0 : 1,
		output: passing ? [{ text: "✓ Same key is reused on delivery retry\n3 passed · 0 failed" }]
			: [{ text: "✓ Sends a scheduled reminder" }, { text: "✗ Uses the same key on retry\nExpected: 1\nReceived: 2", error: true }, { text: "2 passed · 1 failed" }],
	}],
})

export const initialSessions: ReadonlyArray<CodingSession> = [
	{
		id: "reminders", title: "Fix duplicate reminders", repo: "fieldwork/notifications", branch: "fix/reminder-retries", revision: 1,
		state: "review", snapshot: reminderReview(false), messages: [
			{ id: "task", author: owner, at: "9:12 AM", text: "Make sure a retry never sends the same reminder twice." },
			{ id: "review", author: engineer, at: "9:18 AM", text: "The send now carries a dedupe key. The retry test still fails because its job ID changes. The diff and test output are ready to review." },
		],
	},
	{
		id: "search", title: "Speed up workspace search", repo: "fieldwork/workspace", branch: "perf/search-index", revision: 1,
		state: "review", snapshot: {
			files: [{ path: "src/search/index.ts", before: 'const matches = records.filter((row) => row.title.includes(query))',
				after: 'const matches = index.lookup(normalizeQuery(query))' }],
			tests: [{ title: "Matches normalized titles", passed: true, detail: "Mixed-case queries still find the same records." }],
			terminal: [{ id: "search-tests", command: "bun test test/search.test.ts", output: [{ text: "1 passed · 0 failed" }], exitCode: 0 }],
		}, messages: [
			{ id: "task", author: owner, at: "8:30 AM", text: "Speed up title search without changing the matches people get." },
			{ id: "review", author: engineer, at: "8:42 AM", text: "Title search uses the workspace index now. The normalization test passes and the patch is ready for review." },
		],
	},
]

export const workingSnapshot = (id: string) => id === "reminders" ? reminderReview(true) : undefined
export const sessionActivity = (session: CodingSession): ReadonlyArray<Step> => [
	{ id: "files", title: "Prepared a patch", status: "done", result: session.snapshot.files.map(({ path }) => path).join("\n") },
	{ id: "checks", title: "Ran the test suite", status: session.snapshot.tests.every(({ passed }) => passed) ? "done" : "failed",
		result: session.snapshot.tests.map(({ title, passed }) => `${passed ? "PASS" : "FAIL"} ${title}`).join("\n") },
]
