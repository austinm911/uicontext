import { HtmlServer } from "@effect/ui/html"
import { Effect, Layer } from "effect"
import { HttpClient, HttpClientResponse } from "effect/http"
import { describe, expect, it } from "vitest"
import { AuthScreen, authPathsUnder, rateLimitReason, resolveAuthPaths } from "../src/kit/Session.ts"

describe("Sign-in methods", () => {
	it("says when to try again after a rate limit", () => {
		expect(rateLimitReason("300")).toBe("Too many attempts. Try again in 5 minutes.")
		expect(rateLimitReason("60")).toBe("Too many attempts. Try again in 1 minute.")
		expect(rateLimitReason("20")).toBe("Too many attempts. Try again in 20 seconds.")
		expect(rateLimitReason(undefined)).toBe("Too many attempts. Wait a few minutes, then try again.")
	})

	it("puts the link and passkey routes beside the others", () => {
		expect(authPathsUnder("/auth")).toMatchObject({ signInLink: "/auth/sign-in-link", passkey: "/auth/passkey" })
		expect(resolveAuthPaths({ passkey: "/webauthn" }).passkey).toBe("/webauthn")
	})

	const NoServer = Layer.succeed(HttpClient.HttpClient, HttpClient.make((request) => Effect.succeed(HttpClientResponse.fromWeb(request, new Response("{}", { status: 404 })))))
	const render = (props: unknown) =>
		(HtmlServer.renderToHtml as (c: unknown, p: unknown) => Effect.Effect<{ html: string }, Error, HttpClient.HttpClient>)(AuthScreen, props).pipe(Effect.provide(NoServer))

	it("offers the other ways in, and a password field named by its label alone", () =>
		Effect.runPromise(Effect.gen(function* () {
			const { html } = yield* render({ arrival: { _tag: "SignIn" }, claimed: true, methods: ["password", "link", "passkey"] })
			expect(html).toContain("Sign in with a passkey")
			expect(html).toContain("Email me a sign-in link instead")
			expect(html).toContain('for="auth-password-SignIn"')
			const linkFirst = yield* render({ arrival: { _tag: "SignIn" }, claimed: true, methods: ["link"] })
			expect(linkFirst.html).not.toContain('name="password"')
			expect(linkFirst.html).toContain("Email me a sign-in link")
		})))
})
