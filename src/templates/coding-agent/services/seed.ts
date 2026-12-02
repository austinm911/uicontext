import type { TerminalEntry } from "../../../kit/Shell.ts"
import { fresh } from "../../shared/clock.ts"
import { engineer, owner, type PlanItem, type Preview, type Session, type TestResult, type WorkspaceFile } from "../domain/Session.ts"

// The sample sessions the in-memory runner starts with, and the work it pretends to do. Delete this
// file once your runner reports real sessions.

const deliverBefore = `export async function deliver(job: Reminder) {
  const key = deliveryKey(job.deliveryId)
  if (await receipts.has(key)) return

  await mail.send(render(job))
  await receipts.put(key)
}
`
const deliverDraft = `export async function deliver(job: Reminder) {
  const key = deliveryKey(job.id)
  if (await receipts.has(key)) return

  await mail.send(render(job), { key })
  await receipts.put(key)
}
`
const deliverFixed = `export async function deliver(job: Reminder) {
  const key = deliveryKey(job.reminderId)
  if (await receipts.has(key)) return

  await mail.send(render(job), { key })
  await receipts.put(key)
}
`
const testBefore = `it("sends a scheduled reminder", async () => {
  await deliver(reminder)
  expect(mail.count()).toBe(1)
})
`
const testAfter = `${testBefore}
it("uses the same key on retry", async () => {
  await deliver(reminder)
  await deliver(retryOf(reminder))
  expect(mail.count()).toBe(1)
})
`
const keys = `/** The receipt key for one delivery of one reminder. */
export const deliveryKey = (id: string) => \`reminder:\${id}\`
`
const readme = (name: string, line: string) => `# ${name}

${line}

\`\`\`sh
bun install
bun test
\`\`\`
`

const reminderTests = (passing: boolean): ReadonlyArray<TestResult> => [
	{ title: "Sends a scheduled reminder", passed: true, detail: "The first attempt writes a delivery receipt." },
	{ title: "Uses the same key on retry", passed: passing, detail: passing
		? "Both attempts share the reminder key. One message is sent."
		: "Expected 1 message, received 2. A retry receives a new job ID." },
	{ title: "Skips a reminder with a receipt", passed: true, detail: "An existing receipt prevents a second send." },
]
const reminderTerminal = (passing: boolean): TerminalEntry => ({
	id: passing ? "retry" : "initial", cwd: "~/work/notifications", command: "bun test test/reminders.test.ts", exitCode: passing ? 0 : 1,
	output: passing ? [{ text: "✓ Sends a scheduled reminder\n✓ Uses the same key on retry\n✓ Skips a reminder with a receipt\n3 passed · 0 failed" }]
		: [{ text: "✓ Sends a scheduled reminder" }, { text: "✗ Uses the same key on retry\n  Expected: 1\n  Received: 2", error: true }, { text: "✓ Skips a reminder with a receipt\n2 passed · 1 failed" }],
})

/** The working copy after the agent's fix, for a request to fix the reminders session. */
export const reminderFix = {
	file: { path: "src/reminders/deliver.ts", before: deliverBefore, after: deliverFixed } satisfies WorkspaceFile,
	tests: reminderTests(true),
	terminal: reminderTerminal(true),
}

const page = (title: string, accent: string, rows: ReadonlyArray<string>) => {
	const items = rows.map((row, i) => `<rect x="232" y="${150 + i * 58}" width="520" height="44" rx="8" fill="#fff" stroke="#e4e4e7"/><text x="252" y="${177 + i * 58}" font-size="14" fill="#18181b">${row}</text><rect x="660" y="${162 + i * 58}" width="72" height="20" rx="10" fill="${accent}" opacity=".16"/>`).join("")
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500" font-family="Inter, system-ui, sans-serif"><rect width="800" height="500" fill="#fafafa"/><rect width="200" height="500" fill="#f4f4f5"/><rect x="24" y="28" width="24" height="24" rx="6" fill="${accent}"/><text x="58" y="45" font-size="14" font-weight="600" fill="#18181b">fieldwork</text>${["Inbox", "Reminders", "Search", "Settings"].map((label, i) => `<text x="28" y="${102 + i * 34}" font-size="13" fill="${i === 1 ? "#18181b" : "#71717a"}">${label}</text>`).join("")}<text x="232" y="74" font-size="22" font-weight="600" fill="#18181b">${title}</text><text x="232" y="104" font-size="13" fill="#71717a">Preview from the agent's dev server</text>${items}</svg>`
	return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export const previewFor = (repo: string, title: string): Preview => ({
	url: `http://localhost:5173/${repo.split("/")[1] ?? ""}`,
	title,
	image: page(title, "#6366f1", ["Weekly digest · Mondays 9:00", "Invoice due · in 3 days", "Standup notes · daily 9:30", "Renewal · Jan 4"]),
})

const plan = (done: number, labels: ReadonlyArray<string>): ReadonlyArray<PlanItem> =>
	labels.map((label, i) => ({ id: `plan-${i}`, label, status: i < done ? "done" : i === done ? "in-progress" : "not-started" }))

export const seedSessions: ReadonlyArray<Session> = [
	{
		id: "reminders", title: "Fix duplicate reminders", repo: "fieldwork/notifications", branch: "fix/reminder-retries", base: "main", revision: 1,
		state: "review", startedAt: fresh("2026-11-30T12:58:00.000Z"),
		messages: [
			{ id: "task", actor: owner, at: fresh("2026-11-30T12:58:00.000Z"), body: "Make sure a retry never sends the same reminder twice." },
			{ id: "review", actor: engineer, at: fresh("2026-11-30T13:12:00.000Z"), body: "The send now carries a dedupe key. The retry test still fails because its job ID changes. The diff and test output are ready to review." },
		],
		plan: plan(4, ["Find where reminders are sent", "Add a delivery key to the send", "Cover retries with a test", "Run the reminder tests", "Open a pull request"]),
		steps: [
			{ id: "read", title: "Read src/reminders/deliver.ts", status: "succeeded", duration: "0.4s", result: "deliver() sends before it records a receipt." },
			{ id: "edit", title: "Edited 2 files", status: "succeeded", duration: "3.1s", result: "src/reminders/deliver.ts\ntest/reminders.test.ts" },
			{ id: "test", title: "Ran bun test test/reminders.test.ts", status: "failed", duration: "2.4s", result: "2 passed · 1 failed" },
			{ id: "pr", title: "Opened draft pull request #482", status: "succeeded", duration: "1.2s" },
		],
		gate: { id: "gate-test", title: "Run the reminder tests", tool: "shell.run", command: "bun test test/reminders.test.ts", reason: "Runs the test suite in the session's sandbox.", state: "approved", answeredAt: fresh("2026-11-30T13:08:00.000Z") },
		files: [
			{ path: "src/reminders/deliver.ts", before: deliverBefore, after: deliverDraft },
			{ path: "src/reminders/keys.ts", before: keys, after: keys },
			{ path: "test/reminders.test.ts", before: testBefore, after: testAfter },
			{ path: "README.md", before: readme("notifications", "Schedules and delivers reminders."), after: readme("notifications", "Schedules and delivers reminders.") },
		],
		changed: ["src/reminders/deliver.ts", "test/reminders.test.ts"],
		tests: reminderTests(false),
		terminal: [reminderTerminal(false)],
		pullRequest: { number: 482, title: "Fix duplicate reminders on retry", state: "draft", review: "none",
			checks: [{ name: "Typecheck", status: "passed" }, { name: "Unit tests", status: "failed" }, { name: "Lint", status: "passed" }] },
		preview: previewFor("fieldwork/notifications", "Reminders"),
	},
	{
		id: "audit", title: "Export the audit log as CSV", repo: "fieldwork/workspace", branch: "feat/audit-export", base: "main", revision: 0,
		state: "waiting", startedAt: fresh("2026-11-30T13:36:00.000Z"),
		messages: [
			{ id: "task", actor: owner, at: fresh("2026-11-30T13:36:00.000Z"), body: "Let admins download the audit log for a date range as a CSV file." },
			{ id: "plan", actor: engineer, at: fresh("2026-11-30T13:39:00.000Z"), body: "I added the export route and a CSV writer. Before I run the migration that adds the export index, I need your approval." },
		],
		plan: plan(2, ["Add an export route", "Write rows as CSV", "Add an index for date ranges", "Run the tests", "Open a pull request"]),
		steps: [
			{ id: "read", title: "Searched for audit queries", status: "succeeded", duration: "0.6s", result: "src/audit/query.ts\nsrc/routes/admin.ts" },
			{ id: "edit", title: "Edited 2 files", status: "succeeded", duration: "4.0s", result: "src/audit/export.ts\nsrc/routes/admin.ts" },
			{ id: "migrate", title: "Run migration 0042_audit_export_index", status: "waiting", input: "bun run db:migrate" },
		],
		gate: { id: "gate-migrate", title: "Run a database migration", tool: "shell.run", command: "bun run db:migrate --to 0042_audit_export_index",
			reason: "Adds an index to audit_events in the session's database copy.", state: "pending" },
		files: [
			{ path: "src/audit/export.ts", before: null, after: `import { toCsv } from "../csv.ts"
import { auditEvents } from "./query.ts"

/** Every audit event between two dates, as CSV rows. */
export async function exportAudit(from: Date, to: Date) {
  const rows = await auditEvents({ from, to })
  return toCsv(["time", "actor", "action", "target"], rows.map((e) => [e.at, e.actor, e.verb, e.target]))
}
` },
			{ path: "src/routes/admin.ts", before: `router.get("/admin/audit", listAudit)
`, after: `router.get("/admin/audit", listAudit)
router.get("/admin/audit.csv", requireAdmin, downloadAudit)
` },
			{ path: "src/audit/query.ts", before: `export const auditEvents = (range: Range) => db.select().from(events).where(within(range))
`, after: `export const auditEvents = (range: Range) => db.select().from(events).where(within(range))
` },
			{ path: "README.md", before: readme("workspace", "The workspace app and its admin tools."), after: readme("workspace", "The workspace app and its admin tools.") },
		],
		changed: ["src/audit/export.ts", "src/routes/admin.ts"],
		tests: [],
		terminal: [{ id: "typecheck", cwd: "~/work/workspace", command: "bun run typecheck", exitCode: 0, output: [{ text: "No errors." }] }],
		pullRequest: null,
		preview: null,
	},
	{
		id: "search", title: "Speed up workspace search", repo: "fieldwork/workspace", branch: "perf/search-index", base: "main", revision: 1,
		state: "review", startedAt: fresh("2026-11-30T11:40:00.000Z"),
		messages: [
			{ id: "task", actor: owner, at: fresh("2026-11-30T11:40:00.000Z"), body: "Speed up title search without changing the matches people get." },
			{ id: "review", actor: engineer, at: fresh("2026-11-30T11:52:00.000Z"), body: "Title search uses the workspace index now. The normalization test passes and the patch is ready for review." },
		],
		plan: plan(5, ["Profile title search", "Use the workspace index", "Keep matches identical", "Run the search tests", "Open a pull request"]),
		steps: [
			{ id: "profile", title: "Profiled search on 50k records", status: "succeeded", duration: "6.2s", result: "p95 412ms → filter over every record" },
			{ id: "edit", title: "Edited src/search/index.ts", status: "succeeded", duration: "1.8s" },
			{ id: "test", title: "Ran bun test test/search.test.ts", status: "succeeded", duration: "1.1s", result: "1 passed · 0 failed" },
			{ id: "pr", title: "Opened pull request #479", status: "succeeded", duration: "0.9s" },
		],
		gate: null,
		files: [
			{ path: "src/search/index.ts", before: `export function searchTitles(records: Records, query: string) {
  const matches = records.filter((row) => row.title.includes(query))
  return matches.slice(0, 50)
}
`, after: `export function searchTitles(index: TitleIndex, query: string) {
  const matches = index.lookup(normalizeQuery(query))
  return matches.slice(0, 50)
}
` },
			{ path: "test/search.test.ts", before: `it("matches normalized titles", () => {
  expect(searchTitles(index, "Roadmap")).toHaveLength(3)
})
`, after: `it("matches normalized titles", () => {
  expect(searchTitles(index, "Roadmap")).toHaveLength(3)
})
` },
		],
		changed: ["src/search/index.ts"],
		tests: [{ title: "Matches normalized titles", passed: true, detail: "Mixed-case queries still find the same records." }],
		terminal: [{ id: "search-tests", cwd: "~/work/workspace", command: "bun test test/search.test.ts", output: [{ text: "✓ Matches normalized titles\n1 passed · 0 failed" }], exitCode: 0 }],
		pullRequest: { number: 479, title: "Use the workspace index for title search", state: "open", review: "requested",
			checks: [{ name: "Typecheck", status: "passed" }, { name: "Unit tests", status: "passed" }, { name: "Lint", status: "passed" }] },
		preview: previewFor("fieldwork/workspace", "Search"),
	},
]

/** The plan a new session starts with. */
export const newPlan = (): ReadonlyArray<PlanItem> =>
	plan(0, ["Read the code involved", "Make the change", "Run the tests", "Open a pull request"])

/**
 * Each repository's files a new session reads first: where the agent looks before it changes
 * anything. The first is the one it edits. With a real runner, the working copy comes from the
 * sandbox.
 */
export const workingCopies: Readonly<Record<string, ReadonlyArray<{ readonly path: string; readonly text: string }>>> = {
	"fieldwork/notifications": [
		{ path: "src/reminders/schedule.ts", text: `import { deliver } from "./deliver.ts"
import type { Reminder } from "./types.ts"

/** Queues each reminder that's due, oldest first. */
export async function schedule(due: ReadonlyArray<Reminder>) {
	const ordered = [...due].sort((a, b) => a.at.localeCompare(b.at))
	for (const reminder of ordered) await deliver(reminder)
	return ordered.length
}
` },
		{ path: "src/reminders/types.ts", text: `export interface Reminder {
	readonly id: string
	readonly to: string
	readonly at: string
	readonly text: string
}
` },
	],
	"fieldwork/workspace": [
		{ path: "src/audit/routes.ts", text: `import { auditEvents } from "./query.ts"
import { json } from "../http.ts"

/** GET /audit: the workspace's audit events, newest first. */
export async function listAudit(request: Request) {
	const url = new URL(request.url)
	const events = await auditEvents({ workspace: url.searchParams.get("workspace") ?? "" })
	return json({ events })
}
` },
		{ path: "src/audit/query.ts", text: `export interface AuditQuery {
	readonly workspace: string
	readonly from?: string
	readonly to?: string
}

export declare function auditEvents(query: AuditQuery): Promise<ReadonlyArray<{ readonly id: string; readonly at: string; readonly action: string }>>
` },
	],
	"fieldwork/billing": [
		{ path: "src/invoices/totals.ts", text: `import type { Line } from "./types.ts"

/** An invoice's total in cents: each line's quantity times its unit price. */
export function total(lines: ReadonlyArray<Line>) {
	return lines.reduce((sum, line) => sum + line.quantity * line.unitCents, 0)
}
` },
		{ path: "src/invoices/types.ts", text: `export interface Line {
	readonly description: string
	readonly quantity: number
	readonly unitCents: number
}
` },
	],
}

/**
 * The change the sample agent makes in each repository, whatever the task says: real-looking code
 * for the diff, the editor and the pull request. A real runner reports the agent's own edits.
 */
const edits: Readonly<Record<string, { readonly after: string; readonly test: string }>> = {
	"fieldwork/notifications": {
		after: `import { deliver } from "./deliver.ts"
import type { Reminder } from "./types.ts"

/** Queues each reminder that's due, oldest first, at most \`batch\` at a time. */
export async function schedule(due: ReadonlyArray<Reminder>, batch = 50) {
	const ordered = [...due].sort((a, b) => a.at.localeCompare(b.at))
	for (let i = 0; i < ordered.length; i += batch) {
		await Promise.all(ordered.slice(i, i + batch).map(deliver))
	}
	return ordered.length
}
`,
		test: `it("delivers reminders in batches, oldest first", async () => {
	const sent = await schedule(reminders(120), 50)
	expect(sent).toBe(120)
	expect(deliveries.map((d) => d.batch)).toEqual([0, 1, 2])
})
`,
	},
	"fieldwork/workspace": {
		after: `import { auditEvents } from "./query.ts"
import { json } from "../http.ts"

/** GET /audit: the workspace's audit events, newest first, a page at a time. */
export async function listAudit(request: Request) {
	const url = new URL(request.url)
	const limit = Math.min(Number(url.searchParams.get("limit") ?? 50), 200)
	const cursor = url.searchParams.get("cursor") ?? undefined
	const events = await auditEvents({ workspace: url.searchParams.get("workspace") ?? "", before: cursor, limit: limit + 1 })
	const page = events.slice(0, limit)
	return json({ events: page, next: events.length > limit ? page.at(-1)?.id ?? null : null })
}
`,
		test: `it("pages the audit log with a cursor", async () => {
	const first = await get("/audit?workspace=w1&limit=2")
	expect(first.events).toHaveLength(2)
	const second = await get(\`/audit?workspace=w1&limit=2&cursor=\${first.next}\`)
	expect(second.events[0].id).not.toBe(first.events[1].id)
})
`,
	},
	"fieldwork/billing": {
		after: `import type { Line } from "./types.ts"

/** An invoice's total in cents: each line rounded half away from zero, then summed. */
export function total(lines: ReadonlyArray<Line>) {
	return lines.reduce((sum, line) => sum + Math.sign(line.quantity) * Math.round(Math.abs(line.quantity * line.unitCents)), 0)
}
`,
		test: `it("rounds each line before it sums", () => {
	expect(total([{ description: "Seat", quantity: 1.5, unitCents: 333 }])).toBe(500)
	expect(total([{ description: "Refund", quantity: -1.5, unitCents: 333 }])).toBe(-500)
})
`,
	},
}

/** Where a task's words point in a codebase: the folder and the file the agent opens. */
const areas: ReadonlyArray<{ readonly words: RegExp; readonly folder: string; readonly file: string; readonly name: string }> = [
	{ words: /webhook/iu, folder: "webhooks", file: "send", name: "send" },
	{ words: /audit/iu, folder: "audit", file: "routes", name: "listAudit" },
	{ words: /remind/iu, folder: "reminders", file: "schedule", name: "schedule" },
	{ words: /invoice|rounding|vat|tax/iu, folder: "invoices", file: "totals", name: "total" },
	{ words: /search|index/iu, folder: "search", file: "query", name: "search" },
	{ words: /date|time ?zone|calendar/iu, folder: "dates", file: "format", name: "formatDate" },
	{ words: /e-?mail|notif/iu, folder: "email", file: "send", name: "sendEmail" },
	{ words: /login|sign.?in|session|auth/iu, folder: "auth", file: "session", name: "signIn" },
	{ words: /export|csv/iu, folder: "exports", file: "csv", name: "toCsv" },
]

/** The change a task's verb and words ask for, written into the function the agent opens. */
const changes: ReadonlyArray<{ readonly words: RegExp; readonly body: (name: string) => string; readonly test: (name: string) => string }> = [
	{
		words: /retr(y|ies)|backoff/iu,
		body: (name) => `/** Tries again on a failure, waiting 200 ms, then 400, then 800. */
export async function ${name}WithRetry(input: Input, attempts = 3) {
	for (let attempt = 0; ; attempt++) {
		try {
			return await ${name}(input)
		} catch (error) {
			if (attempt + 1 >= attempts) throw error
			await sleep(200 * 2 ** attempt)
		}
	}
}
`,
		test: (name) => `it("retries with backoff, then gives up", async () => {
	const flaky = failing(2)
	await expect(${name}WithRetry(flaky.input)).resolves.toBeDefined()
	expect(flaky.calls).toBe(3)
})
`,
	},
	{
		words: /paginat|cursor|page/iu,
		body: (name) => `/** One page at a time: \`limit\` items after \`cursor\`, and the cursor for the next page. */
export async function ${name}Page(input: Input, cursor?: string, limit = 50) {
	const items = await ${name}({ ...input, after: cursor, limit: limit + 1 })
	const page = items.slice(0, limit)
	return { items: page, next: items.length > limit ? page.at(-1)?.id ?? null : null }
}
`,
		test: (name) => `it("pages with a cursor", async () => {
	const first = await ${name}Page(input, undefined, 2)
	const second = await ${name}Page(input, first.next ?? undefined, 2)
	expect(second.items[0]?.id).not.toBe(first.items[1]?.id)
})
`,
	},
	{
		words: /cache|speed|faster|slow/iu,
		body: (name) => `const cache = new Map<string, Promise<Output>>()

/** The same answer for the same input within a minute, without asking again. */
export function ${name}Cached(input: Input) {
	const key = JSON.stringify(input)
	const hit = cache.get(key)
	if (hit !== undefined) return hit
	const pending = ${name}(input)
	cache.set(key, pending)
	setTimeout(() => cache.delete(key), 60_000)
	return pending
}
`,
		test: (name) => `it("answers a repeat from the cache", async () => {
	await ${name}Cached(input)
	await ${name}Cached(input)
	expect(calls).toBe(1)
})
`,
	},
	{
		words: /validat|check|reject/iu,
		body: (name) => `/** Refuses input that's missing what the call needs, with a reason a person can act on. */
export async function ${name}Checked(input: Input) {
	if (input.id.trim() === "") throw new InvalidInput("Give it an id.")
	return ${name}(input)
}
`,
		test: (name) => `it("rejects an empty id with a reason", async () => {
	await expect(${name}Checked({ ...input, id: "" })).rejects.toThrow("Give it an id.")
})
`,
	},
]

/** "Add retry with backoff to the webhook sender": where the change goes, the change, and its test. */
export const taskEdit = (repo: string, title: string) => {
	const area = areas.find((a) => a.words.test(title))
	const change = changes.find((c) => c.words.test(title))
	// no area or change named in the task: the repository's own file and change
	if (area === undefined || change === undefined) {
		const { file, test } = sampleEdit(repo, title)
		return { read: workingCopies[repo] ?? [], file, test }
	}
	const path = `src/${area.folder}/${area.file}.ts`
	const before = `import type { Input, Output } from "./types.ts"
import { client } from "../client.ts"

/** ${area.folder[0]!.toUpperCase()}${area.folder.slice(1)}: ${area.file}. */
export async function ${area.name}(input: Input): Promise<Output> {
	return client.${area.name}(input)
}
`
	const types = { path: `src/${area.folder}/types.ts`, text: `export interface Input {\n\treadonly id: string\n}\n\nexport interface Output {\n\treadonly id: string\n}\n` }
	const after = `${before.replace('import { client } from "../client.ts"', 'import { client } from "../client.ts"\nimport { sleep } from "../time.ts"')}\n${change.body(area.name)}`
	const test = {
		path: `test/${area.folder}/${area.file}.test.ts`, before: null,
		after: `import { describe, expect, it } from "vitest"\n\ndescribe(${JSON.stringify(title)}, () => {\n${change.test(area.name).split("\n").map((line) => (line === "" ? line : `\t${line}`)).join("\n")}})\n`,
	}
	return { read: [{ path, text: before }, types], file: { path, before, after }, test }
}

/** The agent's edit for a task: the repository's first file changed, and a new test beside it. */
const sampleEdit = (repo: string, title: string) => {
	const [main] = workingCopies[repo] ?? []
	const path = main?.path ?? "src/index.ts"
	const edit = edits[repo]
	const after = edit?.after ?? `${main?.text ?? ""}\n// ${title}\n`
	// the test sits beside what it tests: test/reminders/schedule.test.ts for src/reminders/schedule.ts
	const named = path.replace(/^src\//u, "").replace(/\.ts$/u, "")
	const test = {
		path: `test/${named}.test.ts`, before: null,
		after: `import { describe, expect, it } from "vitest"\n\ndescribe(${JSON.stringify(title)}, () => {\n${(edit?.test ?? "it(\"works\", () => expect(true).toBe(true))\n").split("\n").map((line) => (line === "" ? line : `\t${line}`)).join("\n")}})\n`,
	}
	return { file: { path, before: main?.text ?? null, after }, test }
}
