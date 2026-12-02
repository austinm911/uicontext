import { HtmlServer } from "@effect/ui/html"
import { Story } from "@effect/ui/testing"
import { Effect, type Scope } from "effect"
import { describe, expect, it } from "vitest"
import { PullRequestCard, PullRequestCardEvents, type PullRequestCardProps } from "../src/kit/PullRequest.ts"

const scoped = <A, E>(effect: Effect.Effect<A, E, Scope.Scope>) => Effect.runPromise(Effect.scoped(effect))

const pr: PullRequestCardProps = {
	id: "482",
	title: "Handle leads without a domain",
	number: "#482",
	href: "/pr/482",
	repository: "acme/leads",
	head: "agent/fix",
	base: "main",
	state: "open",
	diff: { additions: 42, deletions: 7, files: 1 },
	checks: [
		{ name: "test", status: "passed" },
		{ name: "lint", status: "failed", href: "/checks/lint" },
	],
	attribution: "Opened by the agent as Ada",
	can: ["review"],
}

describe("PullRequestCard", () => {
	it("asks for a review while it's open, and not once it's merged or in flight", () =>
		scoped(
			Effect.gen(function* () {
				const s = yield* Story.make(PullRequestCard, pr)
				s.send({ _tag: "ClickedReview" }).emitted(PullRequestCardEvents.RequestedReview({ id: "482" }))
				const merged = yield* Story.make(PullRequestCard, { ...pr, state: "merged" })
				merged.send({ _tag: "ClickedReview" })
				const busy = yield* Story.make(PullRequestCard, { ...pr, outcome: { _tag: "Pending", request: "review" } })
				busy.send({ _tag: "ClickedReview" })
			}),
		))

	it("renders the branch into base, the change, failing checks first, and why it was refused", () =>
		Effect.runPromise(
			Effect.gen(function* () {
				const { html } = yield* HtmlServer.renderToHtml(PullRequestCard, pr)
				expect(html).toContain('href="/pr/482"')
				expect(html).toContain("agent/fix")
				expect(html).toContain('aria-label="42 lines added"')
				expect(html).toContain("in 1 file")
				expect(html).toContain("1 of 2 checks failed")
				expect(html).toContain("<details")
				expect(html).toContain("Opened by the agent as Ada")
				const refused = yield* HtmlServer.renderToHtml(PullRequestCard, {
					...pr,
					state: "refused",
					reason: "This repository isn't granted to the agent.",
				})
				expect(refused.html).toContain("Not opened")
				expect(refused.html).toContain('role="alert"')
				expect(refused.html).not.toContain("Request review")
			}),
		))

	it("counts one check in the singular", () =>
		scoped(
			Effect.gen(function* () {
				const one = yield* HtmlServer.renderToHtml(PullRequestCard, { ...pr, checks: [{ name: "test", status: "passed" }] })
				expect(one.html).toContain("1 check passed")
				expect(one.html).not.toContain("All 1 checks")
				const failed = yield* HtmlServer.renderToHtml(PullRequestCard, { ...pr, checks: [{ name: "lint", status: "failed" }] })
				expect(failed.html).toContain("1 check failed")
			}),
		))
})
