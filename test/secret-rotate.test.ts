import { HtmlCommand, HtmlServer } from "@effect/ui/html"
import { Story } from "@effect/ui/testing"
import { Effect, type Scope } from "effect"
import { describe, expect, it } from "vitest"
import { Vault, VaultEvents, type VaultProps } from "../src/kit/Secret.ts"

const scoped = <A, E>(effect: Effect.Effect<A, E, Scope.Scope>) => Effect.runPromise(Effect.scoped(effect))

const props: VaultProps = {
	label: "Secrets",
	items: [
		{ id: "billing", name: "BILLING_API_KEY", saved: { at: "2026-10-14T09:12:00Z" }, scopes: ["Production", "Preview"], expires: "Expires Jan 14", can: ["rotate", "remove"] },
		{ id: "legacy", name: "LEGACY_TOKEN", saved: { at: "2026-05-30T10:00:00Z" } },
	],
}

describe("Vault rotation and scopes", () => {
	it("rotates only after the person confirms, and only where allowed", () =>
		scoped(Effect.gen(function* () {
			const s = yield* Story.make(Vault, props)
			s.send({ _tag: "ClickedRotate", id: "legacy" })
			expect(s.model.rotating).toBe(null)
			s.send({ _tag: "ClickedRotate", id: "billing" })
			expect(s.model.rotating).toBe("billing")
			s.resolve(HtmlCommand.Focus, { found: true })
			s.send({ _tag: "ConfirmedRotate", id: "billing" }).emitted(VaultEvents.RequestedRotate({ id: "billing" }))
		})))

	it("shows where a secret applies and when it expires", () =>
		Effect.runPromise(Effect.gen(function* () {
			const { html } = yield* HtmlServer.renderToHtml(Vault, props)
			expect(html).toContain("Production")
			expect(html).toContain("Expires Jan 14")
			expect(html).toContain('aria-label="Rotate BILLING_API_KEY"')
			expect(html).not.toContain('aria-label="Rotate LEGACY_TOKEN"')
		})))
})
