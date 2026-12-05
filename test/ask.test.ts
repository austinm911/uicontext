import { HtmlCommand, HtmlServer } from "effect/ui/html"
import { Story } from "effect/ui/testing"
import { Effect, type Scope } from "effect"
import { describe, expect, it } from "vitest"
import { Ask, askProblem, type AskProps } from "../src/kit/Ask.ts"

// Question: the agent asks, the answer is checked before it's sent, and the app settles it.

const scoped = <A, E>(effect: Effect.Effect<A, E, Scope.Scope>) => Effect.runPromise(Effect.scoped(effect))

const budget: AskProps = {
	id: "budget",
	question: "What's the monthly budget for ads?",
	actor: { id: "scout", name: "Scout", kind: "agent" },
	input: { kind: "number", unit: "USD", min: 100, max: 5000 },
	can: ["answer"],
}

describe("askProblem", () => {
	it("says what's wrong with an answer, in a sentence", () => {
		expect(askProblem(budget.input, "")).toBe("Write an answer first.")
		expect(askProblem(budget.input, "lots")).toBe("Enter a number, like 250.")
		expect(askProblem(budget.input, "50")).toBe("Enter a number from 100 to 5000.")
		expect(askProblem(budget.input, "1,200")).toBeUndefined()
		expect(askProblem({ kind: "email" }, "grace@")).toBe("Enter an email address, like name@example.com.")
		expect(askProblem({ kind: "url" }, "ftp://files.example.com")).toBe("Enter a full link, starting with https://.")
		expect(askProblem({ kind: "date", min: "2026-12-01" }, "2026-11-30")).toBe("Pick 2026-12-01 or later.")
		expect(askProblem({ maxLength: 5 }, "too long")).toBe("Keep it to 5 characters; this is 8.")
		expect(askProblem({ pattern: "[A-Z]{3}-\\d+", message: "Use an issue key, like PAY-412." }, "pay412")).toBe(
			"Use an issue key, like PAY-412.",
		)
		// a pattern that doesn't compile never blocks an answer
		expect(askProblem({ pattern: "(" }, "anything")).toBeUndefined()
	})
})

describe("Ask's answer", () => {
	const owner: AskProps = {
		id: "owner",
		question: "Who should own PAY-412?",
		actor: { id: "scout", name: "Scout", kind: "agent" },
		options: [{ value: "mira", label: "Mira Patel" }, { value: "ben", label: "Ben Okafor" }],
		can: ["answer"],
	}
	const render = (props: AskProps) => Effect.runPromise(HtmlServer.renderToHtml(Ask, props).pipe(Effect.map((r) => r.html)))
	it("names who answered, once", async () => {
		const mira = { id: "mira", name: "Mira Patel", kind: "person" as const }
		expect(await render({ ...owner, answer: { value: "ben", actor: mira } })).toContain(" · answered by Mira Patel")
		const self = await render({ ...owner, answer: { value: "mira", actor: mira } })
		expect(self).not.toContain("answered by Mira Patel")
		expect(self).toContain(" · answered")
	})
})

describe("Ask", () => {
	it("won't send an answer that fails its checks, then sends a good one with a request id", () =>
		scoped(
			Effect.gen(function* () {
				const s = yield* Story.make(Ask, budget)
				s.send({ _tag: "ChangedText", text: "50" }).send({ _tag: "SubmittedText" })
				// a failed try moves focus back to the field, and nothing is sent
				while (s.current.pending.length > 0) s.resolve(HtmlCommand.Focus, { found: true })
				expect(s.current.emitted).toEqual([])
				expect(s.model.tried).toBe(true)
				s.send({ _tag: "ChangedText", text: "1,200" }).send({ _tag: "SubmittedText" })
				const [answered] = s.current.emitted
				// a number is sent without its separators
				expect(answered).toMatchObject({ _tag: "RequestedAnswer", value: "1200" })
				expect(typeof (answered as { readonly request: string }).request).toBe("string")
				s.emitted(answered!)
				while (s.current.pending.length > 0) s.resolve(HtmlCommand.Focus, { found: true })
			}),
		))

	it("sends nothing for a person who can't answer, or a closed question", () =>
		scoped(
			Effect.gen(function* () {
				const viewer = yield* Story.make(Ask, { ...budget, can: [] })
				viewer.send({ _tag: "ChangedText", text: "300" }).send({ _tag: "SubmittedText" })
				expect(viewer.current.emitted).toEqual([])
				const closed = yield* Story.make(Ask, { ...budget, closed: "Scout moved on without an answer." })
				closed.send({ _tag: "ChangedText", text: "300" }).send({ _tag: "SubmittedText" })
				expect(closed.current.emitted).toEqual([])
			}),
		))
})
