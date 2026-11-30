import { Locator, TestHost } from "@effect/ui/testing"
import { Effect, Layer, type Scope } from "effect"
import { HtmlServer } from "@effect/ui/html"
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http"
import { describe, expect, it } from "vitest"
import { AuthScreen, arrivalOf, authWords } from "../src/kit/Session.ts"
import { run } from "./kit-harness.ts"

// K-AUTH on packages/identity's routes: the words per arrival, an invitation read first, and what each
// arrival posts. The server is a fake HttpClient that records what it was asked.

const server = (answers: Record<string, { status: number; body: unknown }>) => {
	const asked: Array<{ method: string; path: string; body: unknown }> = []
	const client = HttpClient.make((request, url) =>
		Effect.sync(() => {
			const body = request.body._tag === "Uint8Array" ? JSON.parse(new TextDecoder().decode(request.body.body)) : null
			asked.push({ method: request.method, path: url.pathname, body })
			const answer = answers[`${request.method} ${url.pathname}`] ?? { status: 404, body: { error: "Not found." } }
			return HttpClientResponse.fromWeb(
				request,
				new Response(JSON.stringify(answer.body), {
					status: answer.status,
					headers: { "content-type": "application/json" },
				}),
			)
		}),
	)
	// the browser resolves "/api/…" against the page; here, against a made-up origin
	const based = client.pipe(HttpClient.mapRequest(HttpClientRequest.prependUrl("http://app.test")))
	return { asked, layer: Layer.succeed(HttpClient.HttpClient, based) }
}

const mount = (props: unknown, layer: Layer.Layer<HttpClient.HttpClient>) =>
	(
		TestHost.mount as (
			c: unknown,
			p: unknown,
		) => Effect.Effect<TestHost.TestRoot<any, any, any, any>, never, TestHost.TestHost | Scope.Scope | HttpClient.HttpClient>
	)(AuthScreen, props).pipe(
		Effect.provide(layer),
	)

/** waits for queries and commands to answer */
const settle = Effect.gen(function* () {
	for (let i = 0; i < 10; i++) {
		yield* Effect.sleep("2 millis")
		yield* TestHost.settle
	}
})

describe("K-AUTH", () => {
	it("says what each arrival is, in the app's words or the neutral ones", () => {
		expect(authWords({ arrival: { _tag: "SignIn" }, claimed: true }).title).toBe("Log in")
		expect(authWords({ arrival: { _tag: "SignIn" }, claimed: false }).lede).toContain("no owner yet")
		expect(
			authWords({
				arrival: { _tag: "Claim", code: "c" },
				claimed: false,
				copy: { claim: { title: "Set up your team" } },
			}),
		).toEqual({
			title: "Set up your team",
			lede: "You're setting up this workspace. The account you make now is its owner.",
		})
		expect(
			authWords({ arrival: { _tag: "SignIn" }, claimed: false, copy: { signIn: { unclaimed: "Ask for the link." } } })
				.lede,
		).toBe("Ask for the link.")
	})

	it("reads a route's link as an arrival", () => {
		expect(arrivalOf({ claim: "abc" })).toEqual({ _tag: "Claim", code: "abc" })
		expect(arrivalOf({ join: { id: "i1", code: "k" } })).toEqual({ _tag: "Join", id: "i1", code: "k" })
		expect(arrivalOf({ join: { id: "i1", code: undefined } })).toEqual({ _tag: "SignIn" })
		expect(arrivalOf({})).toEqual({ _tag: "SignIn" })
	})

	it("renders a real sign-in form on the server: email and current-password, no name", async () => {
		const { html } = await Effect.runPromise(
			(HtmlServer.renderToHtml as (c: unknown, p: unknown) => Effect.Effect<{ html: string }, Error, HttpClient.HttpClient>)(
				AuthScreen,
				{ arrival: { _tag: "SignIn" }, claimed: true },
			).pipe(Effect.provide(server({}).layer)),
		)
		expect(html).toContain('<form aria-label="Log in"')
		expect(html).toContain('autocomplete="current-password"')
		expect(html).toContain('type="email"')
		expect(html).toContain('name="email"')
		expect(html).toContain('name="password"')
		expect(html).not.toContain('autocomplete="name"')
	})

	it("signs in with the email and password typed", () =>
		run(
			Effect.gen(function* () {
				const fake = server({ "POST /api/auth/sign-in": { status: 200, body: {} } })
				const root = yield* mount({ arrival: { _tag: "SignIn" }, claimed: true }, fake.layer)
				yield* settle
				const [email, password] = root.all(Locator.tag("input")) as Array<any>
				Locator.fire(email, "input", { value: "ana@example.com" })
				Locator.fire(password, "input", { value: "correct horse" })
				yield* TestHost.settle
				Locator.fire(root.get(Locator.tag("form")), "submit", {})
				yield* settle
				expect(fake.asked).toEqual([
					{ method: "POST", path: "/api/auth/sign-in", body: { email: "ana@example.com", password: "correct horse" } },
				])
			}),
		))

	it("shows the server's refusal", () =>
		run(
			Effect.gen(function* () {
				const fake = server({ "POST /api/auth/sign-in": { status: 401, body: { error: "Wrong email or password." } } })
				const root = yield* mount({ arrival: { _tag: "SignIn" }, claimed: true }, fake.layer)
				yield* settle
				Locator.fire(root.get(Locator.tag("form")), "submit", {})
				yield* settle
				expect(Locator.textOf(root.get(Locator.attr("role", "alert")))).toBe("Wrong email or password.")
			}),
		))

	it("makes the owner's account from a claim link", () =>
		run(
			Effect.gen(function* () {
				const fake = server({ "POST /api/auth/sign-up": { status: 200, body: {} } })
				const root = yield* mount({ arrival: { _tag: "Claim", code: "claim-1" }, claimed: false }, fake.layer)
				yield* settle
				expect(root.text()).toContain("Claim this workspace")
				const [name, email, password] = root.all(Locator.tag("input")) as Array<any>
				Locator.fire(name, "input", { value: "Ana" })
				Locator.fire(email, "input", { value: "ana@example.com" })
				Locator.fire(password, "input", { value: "correct horse" })
				yield* TestHost.settle
				Locator.fire(root.get(Locator.tag("form")), "submit", {})
				yield* settle
				expect(fake.asked.at(-1)).toEqual({
					method: "POST",
					path: "/api/auth/sign-up",
					body: { email: "ana@example.com", name: "Ana", password: "correct horse", claimCode: "claim-1" },
				})
			}),
		))

	it("reads an invitation first: its email fills the form, and the sign-up carries the invitation", () =>
		run(
			Effect.gen(function* () {
				const fake = server({
					"GET /api/auth/invitation": { status: 200, body: { valid: true, email: "bo@example.com", role: "member" } },
					"POST /api/auth/sign-up": { status: 200, body: {} },
				})
				const root = yield* mount({ arrival: { _tag: "Join", id: "inv1", code: "k1" }, claimed: true }, fake.layer)
				yield* settle
				const [name, email, password] = root.all(Locator.tag("input")) as Array<any>
				expect(email.attrs?.value ?? email.props?.value).toBe("bo@example.com")
				Locator.fire(name, "input", { value: "Bo" })
				Locator.fire(password, "input", { value: "correct horse" })
				yield* TestHost.settle
				Locator.fire(root.get(Locator.tag("form")), "submit", {})
				yield* settle
				expect(fake.asked.at(-1)!.body).toEqual({
					email: "bo@example.com",
					name: "Bo",
					password: "correct horse",
					invitation: { id: "inv1", code: "k1" },
				})
			}),
		))

	it("says an expired invitation is expired, and won't submit", () =>
		run(
			Effect.gen(function* () {
				const fake = server({ "GET /api/auth/invitation": { status: 200, body: { valid: false } } })
				const root = yield* mount({ arrival: { _tag: "Join", id: "inv1", code: "old" }, claimed: true }, fake.layer)
				yield* settle
				expect(root.text()).toContain("expired or was already used")
				// a disabled submit: the attribute is there (an empty string)
				expect(root.get(Locator.attr("type", "submit")).attrs).toHaveProperty("disabled")
			}),
		))
})
