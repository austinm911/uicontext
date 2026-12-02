import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button, ButtonLink } from "../../../registry/button.ts"
import { sx } from "../../../src/Sx.ts"

const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 8 },
})

export const ButtonSizes = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.row)).children(
		Button(h, { size: "sm", variant: "outline" }).children("Small"),
		Button(h, { variant: "outline" }).children("Default"),
		Button(h, { size: "icon", variant: "outline" }).attr("aria-label", "Add").children("+"),
		ButtonLink(h, "#install", { variant: "ghost" }).children("A link"),
		Button(h).disabled(true).children("Unavailable"),
	)
