import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button } from "../../../../src/Button.ts"

const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 8 },
})

export const ButtonSizes = <M>(h: Html.H<M>) =>
	h.div.attrs(stylex.attrs(styles.row)).children(
		Button(h, { size: "sm" }).children("Small"),
		Button(h).children("Medium"),
		Button(h, { size: "lg" }).children("Large"),
		// an icon-only button names itself for screen readers
		Button(h, { iconOnly: true }).attr("aria-label", "Add a label").children("+"),
	)

export const example = { title: "Sizes", description: "Small for dense toolbars, medium for forms, large for a page’s one main action, and a square icon button.", order: 1 }
