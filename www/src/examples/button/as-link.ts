import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button, ButtonLink } from "../../../../registry/button.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 8 },
})

export const LinksAndDisabled = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.row)).children(
		// going somewhere is a link that looks like a button, so it can open in a new tab
		ButtonLink(h, "#installation").children("Read the setup guide"),
		ButtonLink(h, "#api", { variant: "ghost" }).children("API reference"),
		Button(h, { variant: "outline" }).disabled(true).children("Archived"),
	)

export const example = {
	title: "As a link, and disabled",
	description: "`ButtonLink` renders a real link with the button's look, for going somewhere instead of doing something.",
	order: 4,
}
