import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { KeyHints } from "../../../../src/KeyHints.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	viewer: { display: "grid", gap: space.sm, inlineSize: "min(100%, 34rem)" },
	stage: { display: "grid", placeItems: "center", aspectRatio: "16 / 9", borderRadius: corner.card, backgroundColor: color.app, color: color.muted, fontSize: font.sm },
})

// a photo viewer's hints, at the end of the row; they hide on a phone, where people swipe
export const ViewerHints = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.viewer)).children(
		h.div.attrs({ role: "img", "aria-label": "Site visit, photo 3 of 12", ...sx(styles.stage) }).children("3 / 12"),
		KeyHints(h, {
			align: "end",
			label: "Viewer shortcuts",
			hints: [
				{ keys: ["left", "right"], label: "Previous and next" },
				{ keys: "space", label: "Zoom" },
				{ keys: "d", label: "Download" },
			],
		}),
	)

export const example = { title: "Hidden on touch screens", description: "Without `touch`, the strip hides on phones and tablets, where nobody presses these keys.", order: 1 }
