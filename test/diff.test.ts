import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Story, TestHost } from "@effect/ui/testing"
import { Effect, Schema } from "effect"
import { describe, expect, it } from "vitest"
import {
	applyDecisions,
	Decision,
	diff,
	Diff,
	DiffEvents,
	DiffMessage,
	diffLines,
	diffWords,
	hunks,
	InlineDiff,
} from "../src/kit/Diff.ts"
import { agentPage, renderHtml, run, serverHtml } from "./kitHarness.ts"

const before = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m"].join("\n")
const after = ["a", "B", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m", "n"].join("\n")

describe("K-DIFF's algorithm", () => {
	it("finds a shortest edit script that rebuilds both sides", () => {
		const a = "the quick brown fox".split("")
		const b = "the quack brown box!".split("")
		const changes = diff(a, b)
		expect(changes.filter((c) => c.op !== "insert").map((c) => c.value).join("")).toBe(a.join(""))
		expect(changes.filter((c) => c.op !== "delete").map((c) => c.value).join("")).toBe(b.join(""))
		expect(changes.filter((c) => c.op !== "equal")).toHaveLength(5)
		expect(diff([], ["x"])).toEqual([{ op: "insert", value: "x" }])
		expect(diff(["x"], [])).toEqual([{ op: "delete", value: "x" }])
	})

	it("compares words inside a changed line", () => {
		expect(diffWords("Ship it on Thursday.", "Ship it on Friday.")).toEqual([
			{ op: "equal", value: "Ship it on " },
			{ op: "delete", value: "Thursday" },
			{ op: "insert", value: "Friday" },
			{ op: "equal", value: "." },
		])
		const lines = diffLines("const x = 1\nkeep", "const x = 2\nkeep")
		expect(lines[0]).toMatchObject({ op: "delete", before: 1, words: [{ op: "equal" }, { op: "delete", value: "1" }] })
		expect(lines[1]).toMatchObject({ op: "insert", after: 1 })
		expect(lines[2]).toMatchObject({ op: "equal", before: 2, after: 2 })
	})

	it("groups changes into hunks keyed by their start lines, with context", () => {
		const result = hunks(diffLines(before, after), 2)
		expect(result.map((h) => h.key)).toEqual(["1-1", "11-11"])
		expect(result[0]).toMatchObject({ added: 1, removed: 1 })
		expect(result[1]).toMatchObject({ added: 2, removed: 1 })
		// close changes share one hunk
		expect(hunks(diffLines(before, after), 6)).toHaveLength(1)
	})

	it("round-trips line endings, including newline-only decisions", () => {
		for (const [before, after] of [["x\n", "x"], ["x", "x\n"], ["a\r\nb\r\n", "a\nb\n"], ["", "\n"]] as const) {
			const [hunk] = hunks(diffLines(before, after))
			expect(hunk).toBeDefined()
			expect(applyDecisions(before, after, { [hunk!.key]: "accepted" })).toBe(after)
			expect(applyDecisions(before, after, { [hunk!.key]: "rejected" })).toBe(before)
			expect(applyDecisions(before, before, {})).toBe(before)
		}
	})

	it("applies per-hunk decisions", () => {
		expect(applyDecisions(before, after, { "1-1": "accepted", "11-11": "rejected" }, "accepted", 2)).toBe(
			after.replace("\nn", ""),
		)
		expect(applyDecisions(before, after, {}, "rejected", 2)).toBe(before)
		expect(applyDecisions(before, after, {}, "accepted", 2)).toBe(after)
	})
})

describe("K-DIFF", () => {
	it("server-renders removed text as <del> and added text as <ins>, with numbers for code", async () => {
		const html = await renderHtml(Diff, { id: "d", before: "let a = 1", after: "let a = 2", title: "main.ts" })
		expect(html).toContain("<del")
		expect(html).toContain("<ins")
		expect(html).toContain('aria-label="main.ts"')
		expect(html).toContain('aria-label="1 added"')
		const same = await renderHtml(Diff, { id: "d", before: "x", after: "x" })
		expect(same).toContain("No changes.")
		const inline = await serverHtml((h) => InlineDiff(h, { before: "a calm page", after: "a quiet page" }))
		expect(inline).toMatch(/<del[^>]*>calm<\/del><ins[^>]*>quiet<\/ins>/u)
	})

	it("asks the app to accept or reject a hunk, only while decisions are open", () =>
		Effect.runPromise(
			Effect.scoped(
				Effect.gen(function* () {
					const s = yield* Story.make(Diff, { id: "d", before, after, perHunk: true, context: 2 })
					s.send(DiffMessage.ClickedAccept({ hunk: "1-1" })).emitted(
						DiffEvents.Decided({ id: "d", hunk: "1-1", decision: "accepted" }),
					)
					s.send(DiffMessage.ClickedAccept({ hunk: "nope" }))
					s.send(DiffMessage.ClickedRejectAll()).emitted(DiffEvents.DecidedAll({ id: "d", decision: "rejected" }))
					s.send(DiffMessage.ClickedExpand({ gap: 1 }))
					expect(s.model.expanded).toEqual([1])
					const stale = yield* Story.make(Diff, { id: "d", before, after, perHunk: true, stale: true })
					stale.send(DiffMessage.ClickedAccept({ hunk: "1-1" }))
				}),
			),
		))
})

const PageMessage = UiSchema.TaggedEnum({ Decided: { hunk: Schema.String, decision: Decision } })
const page = (final: boolean) =>
	Html.component({
		name: "Page",
		model: Schema.Struct({ decisions: Schema.Record(Schema.String, Decision) }),
		message: PageMessage,
	}).make({
		init: () => ({ decisions: {} }),
		update: { Decided: ($, { hunk, decision }) => $.evolve({ decisions: (d) => ({ ...d, [hunk]: decision }) }) },
		view: (h, model) =>
			h.div.children(
				Diff(h, {
					props: { id: "change", before, after, perHunk: true, context: 2, decisions: model.decisions, final },
					onEmit: { Decided: ({ hunk, decision }) => PageMessage.Decided({ hunk, decision }), DecidedAll: () => undefined },
				}),
			),
	})

describe("K-DIFF's agent contract", () => {
	it("lists the hunks and decides one, waiting for the app's decision", () =>
		run(
			Effect.gen(function* () {
				const p = yield* agentPage(page(false), {}, ["Diff.*"])
				const snapshot = yield* p.snapshot()
				expect(snapshot.components[0].state.hunks[0]).toMatchObject({ key: "1-1", added: 1, removed: 1, decision: null })
				const done = yield* p.act({ id: "diff:change", action: "ClickedAccept", input: { hunk: "1-1" } })
				expect(done.results[0].error).toBeUndefined()
				const wrong = yield* p.act({ id: "diff:change", action: "ClickedAccept", input: { hunk: "9-9" } })
				expect(wrong.results[0].error).toContain("No change 9-9")
			}),
		))

	it("makes decisions consequential when they apply for real", () =>
		run(
			Effect.gen(function* () {
				const p = yield* agentPage(page(true), {}, ["Diff.*"])
				const snapshot = yield* p.snapshot()
				expect(snapshot.components[0].actions[0]).toMatchObject({ name: "ClickedAccept", consequential: true })
				const stale = yield* p.act({
					id: "diff:change",
					action: "ClickedAccept",
					input: { hunk: "1-1" },
					target: { id: "change", decisions: { "1-1": "rejected" } },
				})
				expect(stale.results[0].error).toContain("changed since your snapshot")
				const ok = yield* p.act({ id: "diff:change", action: "ClickedAccept", input: { hunk: "1-1" }, target: { id: "change", decisions: {} } })
				expect(ok.results[0].error).toBeUndefined()
				yield* TestHost.settle
				expect((yield* p.snapshot()).components[0].state.decisions).toEqual({ "1-1": "accepted" })
			}),
		))
})
