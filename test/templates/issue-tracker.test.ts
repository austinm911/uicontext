import { Effect, Layer } from "effect"
import { describe, expect, it } from "vitest"
import { SampleLatency, sampleTimeAt } from "../../src/templates/shared/sample.ts"
import { IssueTrackerRoute } from "../../src/templates/issue-tracker/routes.ts"
import { Issues } from "../../src/templates/issue-tracker/services/Issues.ts"

// The issue tracker's sample service: what a backend must do for the template to work, checked
// against the in-memory implementation, and the routes every screen links with.

const run = <A, E>(effect: Effect.Effect<A, E, Issues>) =>
	Effect.runPromise(effect.pipe(Effect.provide(Issues.sample.pipe(Layer.provide(Layer.succeed(SampleLatency, 0))))))

describe("issue tracker: sample Issues service", () => {
	it("lists the seed issues and saved views", () =>
		run(Effect.gen(function* () {
			const issues = yield* Issues
			expect((yield* issues.list).length).toBe(13)
			expect((yield* issues.views).map((v) => v.id)).toEqual(["all", "mine", "triage", "board"])
		})))

	it("creates an issue with the next number and the defaults", () =>
		run(Effect.gen(function* () {
			const issues = yield* Issues
			const created = yield* issues.create({ title: "  Ship the template  ", values: { priority: "high" } })
			expect(created).toMatchObject({ id: "43", prefix: "ENG-43", title: "Ship the template", values: { status: "planned", priority: "high" } })
			expect((yield* issues.list)[0]?.id).toBe("43")
		})))

	it("refuses an empty title", () =>
		run(Effect.gen(function* () {
			const issues = yield* Issues
			const error = yield* Effect.flip(issues.create({ title: " ", values: {} }))
			expect(error._tag).toBe("IssueRefused")
		})))

	it("updates a field and refuses Done without an estimate", () =>
		run(Effect.gen(function* () {
			const issues = yield* Issues
			const moved = yield* issues.update({ id: "42", key: "status", value: "done" })
			expect(moved.values["status"]).toBe("done")
			const refused = yield* Effect.flip(issues.update({ id: "41", key: "status", value: "done" }))
			expect(refused).toMatchObject({ _tag: "IssueRefused", reason: "Estimate ENG-41 before marking it Done." })
			const missing = yield* Effect.flip(issues.update({ id: "nope", key: "status", value: "done" }))
			expect(missing._tag).toBe("IssueNotFound")
		})))

	it("gets an issue with its description", () =>
		run(Effect.gen(function* () {
			const issues = yield* Issues
			const detail = yield* issues.get("42")
			expect(detail.issue.title).toBe("Recover drafts after a tab closes")
			expect(detail.description.map((b) => b.type)).toContain("todo")
			expect(detail.threads.length).toBe(2)
			expect(detail.activity[0]?.action).toBe("created the issue")
			expect((yield* Effect.flip(issues.get("nope")))._tag).toBe("IssueNotFound")
		})))

	it("saves a new view, changes it, and deletes it", () =>
		run(Effect.gen(function* () {
			const issues = yield* Issues
			const [all] = yield* issues.views
			const saved = yield* issues.saveView({ id: null, label: "High priority", view: all!.view })
			expect(saved.id).toBe("high-priority")
			yield* issues.saveView({ id: saved.id, label: saved.label, view: { ...all!.view, layout: "board" } })
			expect((yield* issues.views).find((v) => v.id === saved.id)?.view.layout).toBe("board")
			yield* issues.deleteView(saved.id)
			expect((yield* issues.views).some((v) => v.id === saved.id)).toBe(false)
		})))
})

describe("issue tracker: the issue's description, discussion and history", () => {
	it("saves a description, and records each field change with its before and after", () =>
		run(Effect.gen(function* () {
			const issues = yield* Issues
			yield* issues.describe("41", [{ id: "b1", type: "paragraph", content: [{ text: "Cap invites at 50 an hour." }] }])
			yield* issues.update({ id: "41", key: "priority", value: "low" })
			yield* issues.update({ id: "41", key: "assignee", value: "noor" })
			const detail = yield* issues.get("41")
			expect(detail.description[0]?.content[0]?.text).toBe("Cap invites at 50 an hour.")
			expect(detail.activity.map((a) => [a.action, a.from?.label ?? null, a.to?.label ?? null])).toEqual([
				["changed the priority", "High", "Low"],
				["assigned", null, "Noor Patel"],
			])
			expect((yield* Effect.flip(issues.describe("nope", [])))._tag).toBe("IssueNotFound")
		})))

	it("posts, replies, edits and deletes comments, and refuses an empty one", () =>
		run(Effect.gen(function* () {
			const issues = yield* Issues
			const first = yield* issues.comment({ issue: "41", thread: null, body: " Which limit do we start with? " })
			expect(first).toMatchObject({ body: "Which limit do we start with?", mine: true })
			const [thread] = (yield* issues.get("41")).threads
			yield* issues.comment({ issue: "41", thread: thread!.id, body: "50 an hour." })
			yield* issues.editComment("41", first.id, "Which limit first?")
			let threads = (yield* issues.get("41")).threads
			expect(threads[0]?.comments.map((c) => c.body)).toEqual(["Which limit first?", "50 an hour."])
			expect(threads[0]?.comments[0]?.edited).toBe(true)
			yield* issues.deleteComment("41", first.id)
			threads = (yield* issues.get("41")).threads
			expect(threads[0]?.comments.map((c) => c.body)).toEqual(["50 an hour."])
			expect((yield* Effect.flip(issues.comment({ issue: "41", thread: null, body: "  " })))._tag).toBe("IssueRefused")
		})))
})

describe("sample times", () => {
	it("move to when the service starts, keeping their distance from the sample's now", () => {
		const time = sampleTimeAt(Date.parse("2027-03-10T09:00:00.000Z"))
		// written 15 minutes before the sample's now: still 15 minutes ago
		expect(time.instant("2026-11-30T13:30:00.000Z")).toBe("2027-03-10T08:45:00.000Z")
		// due four days after the sample's day: four days from today
		expect(time.day("2026-12-04")).toBe("2027-03-14")
		expect(time.day("2026-11-30T17:30:00.000Z")).toBe("2027-03-10T17:30:00.000Z")
	})
})

describe("issue tracker: routes", () => {
	it("prints and parses every screen", () => {
		expect(IssueTrackerRoute.print(IssueTrackerRoute.Issues())).toBe("/")
		expect(IssueTrackerRoute.print(IssueTrackerRoute.View({ params: { view: "triage" } }))).toBe("/views/triage")
		expect(IssueTrackerRoute.print(IssueTrackerRoute.Issue({ params: { id: "42" } }))).toBe("/issues/42")
		const parsed = IssueTrackerRoute.parse("/issues/42")
		expect(parsed._tag === "Some" && parsed.value._tag).toBe("Issue")
		const unknown = IssueTrackerRoute.parse("/nowhere/at/all")
		expect(unknown._tag === "Some" && unknown.value._tag).toBe("NotFound")
	})
})
