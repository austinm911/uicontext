import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { buttonStyle } from "../../../../src/Button.ts"
import { Separator } from "../../../../src/Separator.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	card: { display: "grid", gap: space.lg, inlineSize: "min(100%, 22rem)" },
	wide: { inlineSize: "100%", justifyContent: "center" },
})

// a sign-in card: two ways in, with "or" between them
export const SignInChoices = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.card)).children(
		h.button.attrs({ type: "button", ...sx(...buttonStyle({ size: "lg" }), styles.wide) }).children("Continue with a passkey"),
		Separator(h, { label: "or" }),
		h.button.attrs({ type: "button", ...sx(...buttonStyle({ tone: "primary", size: "lg" }), styles.wide) }).children("Continue with email"),
	)

export const example = { title: "Between two ways in", uses: "button-family" }
