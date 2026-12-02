import { Component } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { AuthScreen, arrivalOf } from "../../../../src/kit/Session.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, radius } from "../../../../src/tokens.stylex.ts"
import { PretendAuthServer } from "./server.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 26rem)", blockSize: 520, overflow: "hidden", borderRadius: radius.lg, borderWidth: 1, borderStyle: "solid", borderColor: color.line },
})

const InvitationNoDeps = Html.component({
	name: "JoinFromInvitation",
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		h.div.attrs(sx(styles.frame)).children(
			AuthScreen(h, {
				props: {
					arrival: arrivalOf({ join: { id: "inv-42", code: "k3y" } }),
					claimed: true,
					copy: { join: { title: "Join Northwind", lede: "Ana invited you. Make your account to get in." } },
				},
			}),
		),
})

export const JoinFromInvitation = InvitationNoDeps.pipe(Component.provide(PretendAuthServer))

export const example = {
	title: "Joining from an invitation",
	description: "The invitation is read first: the email it was sent to fills the form.",
	order: 1,
}
