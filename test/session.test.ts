import { MessageLog, Query, Route, UiSchema } from "@effect/ui"
import { Locator, TestHost } from "@effect/ui/testing"
import { Effect, Layer, Option, Redacted, Schema, type Scope } from "effect"
import { Html, HtmlServer } from "@effect/ui/html"
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http"
import { describe, expect, it } from "vitest"
import {
	AuthScreen,
	arrivalOf,
	authPathsLayer,
	authPathsUnder,
	authWords,
	defaultAuthPaths,
	Me,
	MeResult,
	resolveAuthPaths,
} from "../src/kit/Session.ts"
import { run } from "./kit-harness.ts"

// K-AUTH on packages/identity's routes: the words per arrival, an invitation read first, and what each
// arrival posts. The server is a fake HttpClient that records what it was asked.

const server = (answers: Record<string, { status: number; body: unknown }>) => {
	const asked: Array<{ method: string; path: string; body: unknown }> = []
	const previewCodes: Array<string | null> = []
	const client = HttpClient.make((request, url) =>
		Effect.sync(() => {
			const body = request.body._tag === "Uint8Array" ? JSON.parse(new TextDecoder().decode(request.body.body)) : null
			asked.push({ method: request.method, path: url.pathname, body })
			if (url.pathname === "/api/auth/invitation") previewCodes.push(url.searchParams.get("code"))
			const route = `${request.method} ${url.pathname}`
			const answer = answers[route + url.search] ?? answers[route] ?? { status: 404, body: { error: "Not found." } }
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
	return { asked, previewCodes, layer: Layer.succeed(HttpClient.HttpClient, based) }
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
	it("decodes the signed-in member from /api/auth/me as a person Actor", () => {
		const me = Schema.decodeUnknownSync(MeResult)({
			claimed: true,
			member: { id: "u1", name: "Ana", email: "ana@example.com", role: "owner" },
		})
		expect(me.member).toEqual({ id: "u1", name: "Ana", kind: "person", email: "ana@example.com", role: "owner" })
	})

	it("says what each arrival is, in the app's words or the neutral ones", () => {
		expect(authWords({ arrival: { _tag: "SignIn" }, claimed: true }).title).toBe("Log in")
		expect(authWords({ arrival: { _tag: "SignIn" }, claimed: false }).lede).toContain("no owner yet")
		expect(
			authWords({
				arrival: arrivalOf({ claim: "c" }),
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
		expect(arrivalOf({ claim: "abc" })).toEqual({ _tag: "Claim", code: Redacted.make("abc") })
		expect(arrivalOf({ join: { id: "i1", code: "k" } })).toEqual({ _tag: "Join", id: "i1", code: Redacted.make("k") })
		expect(arrivalOf({ join: { id: "i1", code: undefined } })).toEqual({ _tag: "SignIn" })
		expect(arrivalOf({})).toEqual({ _tag: "SignIn" })
		const protectedCode = Redacted.make("already-protected")
		const arrival = arrivalOf({ claim: protectedCode })
		expect(arrival._tag === "Claim" && arrival.code).toBe(protectedCode)
	})

	it("can keep a claim route protected before mounting the screen", () =>
		run(Effect.gen(function* () {
			const code = "fixture-parent-claim"
			const routes = Route.union({
				Claim: Route.make("/claim", { search: { code: Schema.optional(Schema.RedactedFromValue(Schema.String)) } }),
			})
			const route = Option.getOrThrow(routes.parse(`/claim?code=${code}`))
			expect(routes.print(route)).toBe(`/claim?code=${code}`)
			expect(arrivalOf({ claim: route.search.code })).toEqual({ _tag: "Claim", code: Redacted.make(code) })
			const Message = UiSchema.TaggedEnum({ ChangedRoute: { route: routes } })
			const state = Schema.Struct({ route: routes })
			const Parent = Html.component({ name: "RouteOwner", props: state, model: state, message: Message }).make({
				init: ($) => ({ route: $.props.route }),
				update: { ChangedRoute: ($, { route }) => $.evolve({ route }) },
				view: (h) => h.div.children("Authentication route"),
			})
			const root = yield* TestHost.mount(Parent, { route })
			yield* TestHost.settle
			root.send(Message.ChangedRoute({ route }))
			yield* TestHost.settle
			const frames = root.log().map(MessageLog.makeEncoder().encode)
			expect(frames.some((entry) => entry._tag === "Mounted")).toBe(true)
			expect(frames.some((entry) => entry._tag === "Update")).toBe(true)
			expect(JSON.stringify(frames).includes(code)).toBe(false)
		})))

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

	it("keeps a claim code out of mounted props and authentication command logs", () =>
		run(Effect.gen(function* () {
			const code = "fixture-claim-for-wire-test"
			const fake = server({ "POST /api/auth/sign-up": { status: 200, body: {} } })
			const root = yield* mount({ arrival: arrivalOf({ claim: code }), claimed: false }, fake.layer)
			yield* settle
			Locator.fire(root.get(Locator.tag("form")), "submit", {})
			yield* settle
			expect(fake.asked.at(-1)?.body).toMatchObject({ claimCode: code })
			const encoder = MessageLog.makeEncoder()
			const frames = root.log().map(encoder.encode)
			expect(frames.some((entry) => entry._tag === "Mounted")).toBe(true)
			expect(frames.some((entry) => entry._tag === "CommandStarted")).toBe(true)
			expect(JSON.stringify(frames).includes(code)).toBe(false)
		})))

	it("uses separate preview cache entries for two codes on one invitation without logging either code", () =>
		run(Effect.gen(function* () {
			const withdrawn = "fixture-withdrawn-invitation"
			const valid = "fixture-current-invitation"
			const route = "GET /api/auth/invitation?id=inv1&code="
			const fake = server({
				[route + withdrawn]: { status: 200, body: { valid: false } },
				[route + valid]: { status: 200, body: { valid: true, email: null, role: "member" } },
				"POST /api/auth/sign-up": { status: 200, body: {} },
			})
			const propsFor = (code: string) => ({ arrival: arrivalOf({ join: { id: "inv1", code } }), claimed: true })
			const root = yield* mount(propsFor(withdrawn), fake.layer)
			yield* settle
			expect(root.text()).toContain("expired")
			root.setProps(propsFor(valid))
			yield* settle
			expect(root.text()).not.toContain("expired")
			expect(fake.previewCodes).toEqual([withdrawn, valid])
			Locator.fire(root.get(Locator.tag("form")), "submit", {})
			yield* settle
			expect(fake.asked.at(-1)?.body).toMatchObject({ invitation: { id: "inv1", code: valid } })
			const encoder = MessageLog.makeEncoder()
			const frames = root.log().map(encoder.encode)
			expect(frames.filter((entry) => entry._tag === "FetchStarted")).toHaveLength(2)
			expect(frames.some((entry) => entry._tag === "PropsChanged")).toBe(true)
			const encoded = JSON.stringify(frames)
			expect(encoded.includes(withdrawn)).toBe(false)
			expect(encoded.includes(valid)).toBe(false)
		})))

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
				const root = yield* mount({ arrival: arrivalOf({ claim: "claim-1" }), claimed: false }, fake.layer)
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
				const root = yield* mount({ arrival: arrivalOf({ join: { id: "inv1", code: "k1" } }), claimed: true }, fake.layer)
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
				const root = yield* mount({ arrival: arrivalOf({ join: { id: "inv1", code: "old" } }), claimed: true }, fake.layer)
				yield* settle
				expect(root.text()).toContain("expired or was already used")
				// a disabled submit: the attribute is there (an empty string)
				expect(root.get(Locator.attr("type", "submit")).attrs).toHaveProperty("disabled")
			}),
		))
})

describe("session routes", () => {
	it("default to /api/auth and move under a base or by single route", () => {
		expect(defaultAuthPaths).toEqual({
			me: "/api/auth/me",
			signIn: "/api/auth/sign-in",
			signUp: "/api/auth/sign-up",
			signOut: "/api/auth/sign-out",
			invitation: "/api/auth/invitation",
			signInLink: "/api/auth/sign-in-link",
			passkey: "/api/auth/passkey",
		})
		expect(resolveAuthPaths(undefined)).toBe(defaultAuthPaths)
		expect(resolveAuthPaths("/auth/")).toEqual(authPathsUnder("/auth"))
		expect(resolveAuthPaths({ me: "/session" })).toEqual({ ...defaultAuthPaths, me: "/session" })
		expect(resolveAuthPaths({ base: "/v2/auth", signIn: "/login" })).toEqual({
			...authPathsUnder("/v2/auth"),
			signIn: "/login",
		})
		expect(resolveAuthPaths({ signOut: "/bye" }, authPathsUnder("/a"))).toEqual({ ...authPathsUnder("/a"), signOut: "/bye" })
	})

	it("signs in at the routes a component above provides", () =>
		run(
			Effect.gen(function* () {
				const fake = server({ "POST /auth/sign-in": { status: 200, body: {} } })
				const root = yield* mount({ arrival: { _tag: "SignIn" }, claimed: true }, fake.layer).pipe(
					Effect.provide(authPathsLayer("/auth")),
				)
				yield* settle
				const [email, password] = root.all(Locator.tag("input")) as Array<any>
				Locator.fire(email, "input", { value: "ana@example.com" })
				Locator.fire(password, "input", { value: "correct horse" })
				yield* TestHost.settle
				Locator.fire(root.get(Locator.tag("form")), "submit", {})
				yield* settle
				expect(fake.asked.map((a) => `${a.method} ${a.path}`)).toEqual(["POST /auth/sign-in"])
			}),
		))

	it("lets the screen's own paths win over the provided ones", () =>
		run(
			Effect.gen(function* () {
				const fake = server({
					"GET /people/invite": { status: 200, body: { valid: true, email: null, role: "member" } },
					"POST /people/join": { status: 200, body: {} },
				})
				const root = yield* mount(
					{
						arrival: arrivalOf({ join: { id: "inv1", code: "k1" } }),
						claimed: true,
						paths: { invitation: "/people/invite", signUp: "/people/join" },
					},
					fake.layer,
				).pipe(Effect.provide(authPathsLayer("/auth")))
				yield* settle
				const [name, email, password] = root.all(Locator.tag("input")) as Array<any>
				Locator.fire(name, "input", { value: "Bo" })
				Locator.fire(email, "input", { value: "bo@example.com" })
				Locator.fire(password, "input", { value: "correct horse" })
				yield* TestHost.settle
				Locator.fire(root.get(Locator.tag("form")), "submit", {})
				yield* settle
				expect(fake.asked.map((a) => `${a.method} ${a.path}`)).toEqual(["GET /people/invite", "POST /people/join"])
			}),
		))

	it("reads who is signed in from the provided route", async () => {
		const fake = server({
			"GET /auth/me": {
				status: 200,
				body: { claimed: true, member: { id: "u1", name: "Ana", email: "ana@example.com", role: "owner" } },
			},
		})
		const me = await Effect.runPromise(
			Me.get({}).pipe(Effect.provide(Layer.merge(Me.layer, Query.layer())), Effect.provide(fake.layer), Effect.provide(authPathsLayer({ me: "/auth/me" }))),
		)
		expect(me.member?.name).toBe("Ana")
		expect(fake.asked.map((a) => a.path)).toEqual(["/auth/me"])
	})
})
