import { HtmlServer } from "@effect/ui/html"
import { Story } from "@effect/ui/testing"
import { Effect, type Scope } from "effect"
import { describe, expect, it } from "vitest"
import { SkillLibrary, SkillLibraryEvents, type SkillLibraryProps } from "../src/kit/Skills.ts"

const scoped = <A, E>(effect: Effect.Effect<A, E, Scope.Scope>) => Effect.runPromise(Effect.scoped(effect))

const props: SkillLibraryProps = {
	id: "lib",
	label: "Skills",
	skills: [
		{ id: "d", name: "Expenses", description: "Use for receipts.", draft: true },
		{ id: "t", name: "Triage", description: "Use for tickets.", published: true, unsynced: true, enabled: true },
		{ id: "r", name: "Deploy", description: "Before deploys.", enabled: true, readOnly: { tone: "neutral", text: "Change it by pull request." } },
	],
	scopes: [
		{ id: "me", label: "Personal" },
		{ id: "team", label: "Team" },
	],
	scope: "me",
	can: ["create", "edit", "delete", "publish", "sync", "enable", "default", "accept"],
	limit: { used: 3, max: 50 },
}

describe("SkillLibrary", () => {
	it("won't save without a description, then saves a new skill", () =>
		scoped(
			Effect.gen(function* () {
				const s = yield* Story.make(SkillLibrary, props)
				s.send({ _tag: "ClickedNew" }).send({ _tag: "UpdatedDraft", name: "Standup" }).send({ _tag: "SubmittedDraft" })
				expect(s.model.editing?.tried).toBe(true)
				s.send({ _tag: "UpdatedDraft", description: "Use every morning." }).send({ _tag: "UpdatedDraft", body: "List blockers." })
				s.send({ _tag: "SubmittedDraft" }).emitted(
					SkillLibraryEvents.RequestedSave({ id: "lib", skill: null, name: "Standup", description: "Use every morning.", body: "List blockers." }),
				)
			}),
		))

	it("accepts drafts, syncs and publishes, switches, and leaves read-only skills alone", () =>
		scoped(
			Effect.gen(function* () {
				const s = yield* Story.make(SkillLibrary, props)
				s.send({ _tag: "ClickedAccept", skill: "d" }).emitted(SkillLibraryEvents.RequestedAccept({ id: "lib", skill: "d" }))
				s.send({ _tag: "ClickedPublish", skill: "d", publish: true })
				s.send({ _tag: "ClickedSync", skill: "t" }).emitted(SkillLibraryEvents.RequestedSync({ id: "lib", skill: "t" }))
				s.send({ _tag: "ToggledEnabled", skill: "t", on: false }).emitted(
					SkillLibraryEvents.RequestedEnable({ id: "lib", skill: "t", on: false }),
				)
				s.send({ _tag: "ToggledEnabled", skill: "r", on: false }).send({ _tag: "ClickedEdit", skill: "r" })
				expect(s.model.editing).toBeNull()
				s.send({ _tag: "ChoseScope", scope: "team" }).emitted(SkillLibraryEvents.RequestedScope({ id: "lib", scope: "team" }))
			}),
		))

	it("deletes after a confirmation, and stops creating at the limit", () =>
		scoped(
			Effect.gen(function* () {
				const s = yield* Story.make(SkillLibrary, props)
				s.send({ _tag: "ClickedDelete", skill: "r" })
				expect(s.model.deleting).toBeNull()
				s.send({ _tag: "ClickedDelete", skill: "t" }).send({ _tag: "ConfirmedDelete" }).emitted(
					SkillLibraryEvents.RequestedDelete({ id: "lib", skill: "t" }),
				)
				const full = yield* Story.make(SkillLibrary, { ...props, limit: { used: 50, max: 50 } })
				full.send({ _tag: "ClickedNew" })
				expect(full.model.editing).toBeNull()
			}),
		))

	it("renders state badges, switches and the read-only reason", () =>
		Effect.runPromise(
			Effect.gen(function* () {
				const { html } = yield* HtmlServer.renderToHtml(SkillLibrary, props)
				expect(html).toContain("Draft from the agent")
				expect(html).toContain("Changes not synced")
				expect(html).toContain('role="switch"')
				expect(html).toContain("Change it by pull request.")
				expect(html).toContain("3 of 50")
				expect(html).not.toContain('aria-label="Delete Deploy"')
			}),
		))
})
