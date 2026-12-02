import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button } from "../../../../registry/button.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 8 },
})

export const ButtonDemo = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.row)).children(
		Button(h).children("Save changes"),
		Button(h, { variant: "outline" }).children("Cancel"),
		Button(h, { variant: "ghost" }).children("Details"),
		Button(h, { variant: "destructive" }).children("Delete"),
	)

export const example = { title: "Variants" }
