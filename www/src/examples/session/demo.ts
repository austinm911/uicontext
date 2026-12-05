import { Component } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { AuthScreen } from "../../../../src/kit/Session.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner } from "../../../../src/tokens.stylex.ts"
import { PretendAuthServer } from "./server.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 26rem)", blockSize: 560, overflow: "hidden", borderRadius: corner.card, borderWidth: 1, borderStyle: "solid", borderColor: color.line },
})

const SignInNoDeps = Html.component({
	name: "SignIn",
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		h.div.attrs(sx(styles.frame)).children(
			AuthScreen(h, {
				props: {
					arrival: { _tag: "SignIn" },
					claimed: true,
					methods: ["password", "link", "passkey"],
					copy: { signIn: { title: "Sign in to Northwind", lede: "Use your work email." }, emailPlaceholder: "you@northwind.example" },
				},
			}),
		),
})

// the pretend server stands in for your auth routes
export const SignIn = SignInNoDeps.pipe(Component.provide(PretendAuthServer))

export const example = {
	title: "Password, email link or passkey",
	description: "A wrong password says what to check; the fourth try in a row is rate limited. An emailed link signs in without one.",
}
