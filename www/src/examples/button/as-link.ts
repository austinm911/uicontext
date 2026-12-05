import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button, ButtonLink } from "../../../../src/Button.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: space.md },
})

export const LinksAndDisabled = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.row)).children(
		// going somewhere is a link that looks like a button, so it can open in a new tab
		ButtonLink(h, "#installation", { tone: "primary" }).children("Read the setup guide"),
		ButtonLink(h, "#api", { emphasis: "ghost" }).children("API reference"),
		Button(h).disabled(true).children("Archived"),
	)

export const example = {
	title: "As a link, and disabled",
	description: "`ButtonLink` renders a real link with the button's look, for going somewhere instead of doing something.",
	order: 4,
}
