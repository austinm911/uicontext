import { Effect, Layer } from "effect"
import { HttpClient, HttpClientResponse } from "effect/http"

// A pretend auth server for the examples. "maya@northwind.example" with "correct horse" signs in;
// a wrong password is refused, and the fourth try in a row is rate limited for five minutes.
let tries = 0

const answer = (url: URL, body: unknown): { status: number; body: unknown; headers?: Record<string, string> } => {
	const fields = (body ?? {}) as { email?: string; password?: string }
	switch (url.pathname) {
		case "/api/auth/invitation":
			return { status: 200, body: { valid: true, email: "bo@northwind.example", role: "member" } }
		case "/api/auth/sign-in": {
			if (fields.email === "maya@northwind.example" && fields.password === "correct horse") return { status: 200, body: {} }
			tries += 1
			return tries > 3
				? { status: 429, body: { error: "Too many attempts." }, headers: { "retry-after": "300" } }
				: { status: 401, body: { error: "That email and password don’t match. Check both, or email yourself a sign-in link." } }
		}
		case "/api/auth/sign-in-link":
			return { status: 202, body: {} }
		case "/api/auth/passkey":
			return { status: 404, body: { error: "No passkey is registered here." } }
		default:
			return { status: 409, body: { error: "An account with this email already exists. Sign in instead." } }
	}
}

export const PretendAuthServer = Layer.succeed(
	HttpClient.HttpClient,
	HttpClient.make((request, url) =>
		Effect.gen(function* () {
			const text = request.body._tag === "Uint8Array" ? new TextDecoder().decode(request.body.body) : ""
			const reply = answer(url, text === "" ? {} : JSON.parse(text))
			yield* Effect.sleep("400 millis")
			return HttpClientResponse.fromWeb(
				request,
				new Response(JSON.stringify(reply.body), { status: reply.status, headers: { "content-type": "application/json", ...reply.headers } }),
			)
		}),
	),
)
