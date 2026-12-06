import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ImageCompare } from "../../../../src/ImageCompare.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { picture } from "../_shared/pictures.ts"
import { germanLabel, longTitle } from "../_shared/worst-data.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xl, inlineSize: "min(100%, 44rem)" } })

// a caption longer than the frame beside the mode switch, chips with long or right-to-left labels, a
// panorama and a picture far taller than wide, the line starting at an edge, and a picture that fails to load
export const ImageCompareWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		ImageCompare(h, {
			key: "pano",
			props: {
				id: "worst-pano",
				label: longTitle,
				before: { src: picture(4000, 500, 0), alt: "The harbor before the new pier", label: `${germanLabel} v1.4.0-rc.12` },
				after: { src: picture(4000, 500, 1), alt: "The harbor after the new pier", label: "بعد" },
				width: 4000,
				height: 500,
				start: 0,
				modes: true,
			},
		}),
		ImageCompare(h, {
			key: "tall",
			props: {
				id: "worst-tall",
				label: "灯台、改修の前後 🗼",
				before: { src: "data:image/png;base64,AAAA", alt: "The lighthouse before its repaint" },
				after: { src: picture(300, 900, 2), alt: "The lighthouse after its repaint" },
				width: 300,
				height: 900,
				start: 100,
				vertical: true,
			},
		}),
	)

export const example = { title: "Worst case" }
