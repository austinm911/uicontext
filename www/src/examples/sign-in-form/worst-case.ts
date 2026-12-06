import { Component } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import { HttpClient, HttpClientResponse } from "effect/http"
import { AuthScreen, arrivalOf } from "../../../../src/Session.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail } from "../_shared/worst-case.ts"

const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", justifyContent: "center", gap: space.lg },
	frame: { inlineSize: "min(100%, 280px)", blockSize: 620, overflow: "hidden", borderRadius: corner.card, borderWidth: 1, borderStyle: "solid", borderColor: color.line },
})

// an invitation sent to an address with nowhere to break, and a refusal that runs long
const WorstAuthServer = Layer.succeed(
	HttpClient.HttpClient,
	HttpClient.make((request, url) =>
		Effect.gen(function* () {
			const reply =
				url.pathname === "/api/auth/invitation"
					? { status: 200, body: { valid: true, email: longEmail, role: "member" } }
					: url.pathname === "/api/auth/sign-in-link"
						? { status: 202, body: {} }
						: { status: 401, body: { error: `We couldn't sign you in to Northwind Industries Holdings. Check the email and password, or ask an admin at ${longEmail} to reset it.` } }
			yield* Effect.sleep("400 millis")
			return HttpClientResponse.fromWeb(request, new Response(JSON.stringify(reply.body), { status: reply.status, headers: { "content-type": "application/json" } }))
		}),
	),
)

// a 280px column: a long German title and lede with every method, a join that fills in the long
// address, and Arabic right to left
const WorstNoDeps = Html.component({
	name: "SignInWorstCase",
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		h.div.attrs(sx(styles.row)).children(
			h.div.attrs(sx(styles.frame)).children(
				AuthScreen(h, {
					key: "sign-in",
					props: {
						arrival: { _tag: "SignIn" },
						claimed: true,
						methods: ["password", "link", "passkey"],
						copy: {
							signIn: { title: `${germanLabel} für Northwind Industries Holdings`, lede: "Melden Sie sich mit Ihrer geschäftlichen E-Mail-Adresse an, um fortzufahren." },
							emailPlaceholder: longEmail,
						},
					},
				}),
			),
			h.div.attrs(sx(styles.frame)).children(
				AuthScreen(h, {
					key: "join",
					props: {
						arrival: arrivalOf({ join: { id: "inv-worst", code: "k3y" } }),
						claimed: true,
						copy: { join: { title: "Join Northwind Industries Holdings", lede: "Aleksandra Wiśniewska-Kowalczyk invited you to the Procurement and Vendor Management workspace." } },
					},
				}),
			),
			h.div.attrs({ dir: "rtl", ...sx(styles.frame) }).children(
				AuthScreen(h, {
					key: "rtl",
					props: {
						arrival: { _tag: "SignIn" },
						claimed: true,
						copy: { signIn: { title: "تسجيل الدخول إلى نورثويند", lede: "استخدم بريدك الإلكتروني للعمل." } },
					},
				}),
			),
		),
})

export const SignInWorstCase = WorstNoDeps.pipe(Component.provide(WorstAuthServer))

export const example = { title: "Worst case" }
