import { UiSchema } from "@effect/ui"
import { Html, HtmlServer } from "@effect/ui/html"
import { TestHost } from "@effect/ui/testing"
import { Effect, Layer, Schema, type Scope } from "effect"
import { describe, expect, it } from "vitest"
import * as Agent from "../src/agent/Agent.ts"
import { makeTools } from "../src/agent/AgentPage.ts"
import { Approval } from "../src/kit/Approval.ts"
import { Composer } from "../src/kit/Composer.ts"

// The agent contracts of the conversation kit, driven through the page tools on TestHost.

const PageMessage = UiSchema.TaggedEnum({ Chose: { choice: Schema.String }, Sent: { text: Schema.String } })

const Page = Html.component({
	name: "Page",
	props: Schema.Struct({ canAnswer: Schema.Boolean }),
	model: Schema.Struct({ chosen: Schema.NullOr(Schema.String), sent: Schema.Array(Schema.String) }),
	message: PageMessage,
}).make({
	init: () => ({ chosen: null, sent: [] }),
	update: {
		Chose: ($, { choice }) => $.evolve({ chosen: choice }),
		Sent: ($, { text }) => $.evolve({ sent: (s) => [...s, text] }),
	},
	view: (h, model) =>
		h.div.children(
			Approval(h, {
				key: "approval",
				props: {
					id: "email",
					title: "Email finance",
					fields: [{ label: "To", value: "finance@example.com" }],
					digest: "email:finance:7f3a",
					requester: { id: "a1", name: "Scout", agent: true },
					choices: [
						{ id: "deny", label: "Deny" },
						{ id: "allow", label: "Allow", primary: true },
					],
					canAnswer: h.props.canAnswer,
					state:
						model.chosen === null
							? { _tag: "Pending" }
							: { _tag: "Answered", choice: model.chosen, by: "Ada", at: "now" },
				},
				onEmit: { Chose: ({ choice }) => PageMessage.Chose({ choice }) },
			}),
			Composer(h, {
				key: "composer",
				props: { label: "Message" },
				onEmit: { Sent: ({ text }) => PageMessage.Sent({ text }), Attached: () => undefined },
			}),
			h.output.children(`chosen=${model.chosen ?? "-"} sent=${model.sent.join("|")}`),
		),
})

const setup = (canAnswer: boolean) =>
	Effect.gen(function* () {
		const registry = Agent.makeRegistry()
		const tools = makeTools({
			registry,
			allow: { actions: ["Approval.ClickedChoice", "Composer.*"] },
			policy: { decide: () => Effect.succeed("allow") },
		})
		const act = (steps: ReadonlyArray<any>) =>
			Effect.promise(() =>
				tools.find((t) => t.name === "page_act")!.execute({ steps }, new AbortController().signal),
			) as Effect.Effect<any>
		const root = yield* TestHost.mount(Page, { canAnswer }).pipe(
			Effect.provide(Layer.succeed(Agent.AgentRegistry, registry)),
		)
		yield* TestHost.settle
		return { root, act, registry }
	})

const run = <A, E>(effect: Effect.Effect<A, E, TestHost.TestHost | Scope.Scope>) =>
	Effect.runPromise(effect.pipe(Effect.scoped, Effect.provide(TestHost.layer())))

describe("Approval's answered footer", () => {
	it.each([
		{ at: "", footer: "Allow · Ada" },
		{ at: "  ", footer: "Allow · Ada" },
		{ at: "10:30 AM", footer: "Allow · Ada · 10:30 AM" },
	])("renders the outcome for timestamp '$at'", ({ at, footer }) =>
		Effect.runPromise(
			Effect.gen(function* () {
				const { html } = yield* HtmlServer.renderToHtml(Approval, {
					id: "email",
					title: "Email finance",
					fields: [],
					digest: "email:finance:7f3a",
					requester: { id: "a1", name: "Scout" },
					choices: [{ id: "allow", label: "Allow" }],
					canAnswer: false,
					state: { _tag: "Answered", choice: "allow", by: "Ada", at },
				})
				expect(html).toContain(`>${footer}</span>`)
			}),
		),
	)
})

describe("Approval's agent contract", () => {
	it("answers only against the exact action's digest", () =>
		run(
			Effect.gen(function* () {
				const { act, root } = yield* setup(true)
				const stale = yield* act([
					{
						id: "approval:email",
						action: "ClickedChoice",
						input: { choice: "allow" },
						target: { digest: "email:finance:0000" },
					},
				])
				expect(stale.results[0].error).toContain("changed since your snapshot")
				const bad = yield* act([
					{
						id: "approval:email",
						action: "ClickedChoice",
						input: { choice: "maybe" },
						target: { digest: "email:finance:7f3a" },
					},
				])
				expect(bad.results[0].error).toContain("isn't one of this approval's choices")
				const ok = yield* act([
					{
						id: "approval:email",
						action: "ClickedChoice",
						input: { choice: "allow" },
						target: { digest: "email:finance:7f3a" },
					},
				])
				expect(ok.results[0].error).toBeUndefined()
				yield* TestHost.settle
				expect(root.text()).toContain("chosen=allow")
			}),
		))

	it("can't be answered by an agent acting for someone who may not answer", () =>
		run(
			Effect.gen(function* () {
				const { act, root } = yield* setup(false)
				const result = yield* act([
					{
						id: "approval:email",
						action: "ClickedChoice",
						input: { choice: "allow" },
						target: { digest: "email:finance:7f3a" },
					},
				])
				expect(result.results[0].error).toContain("isn't available")
				yield* TestHost.settle
				expect(root.text()).toContain("chosen=-")
			}),
		))
})

describe("Composer's agent contract", () => {
	it("writes a draft and sends it, as a person would", () =>
		run(
			Effect.gen(function* () {
				const { act, root } = yield* setup(true)
				const result = yield* act([
					{ id: "composer:Message", action: "ChangedDraft", input: { text: "Use the work card" } },
					{ id: "composer:Message", action: "SubmittedDraft" },
				])
				expect(result.results.map((r: { error?: string }) => r.error)).toEqual([undefined, undefined])
				yield* TestHost.settle
				expect(root.text()).toContain("sent=Use the work card")
			}),
		))
})
