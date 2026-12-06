import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { ImageCrop } from "../../../../src/upload/ImageCrop.ts"
import { picture } from "../_shared/pictures.ts"

const styles = stylex.create({ stack: { display: "grid", gap: space.xl, inlineSize: "min(100%, 34rem)" } })

// a phone screenshot 30 times taller than wide in a cover frame, a panorama in a circle, a 40-pixel
// icon, and a picture that doesn't load
const cases = [
	{ key: "tall", src: picture(300, 9_000, 1), label: "Cover image", aspect: 16 / 9 },
	{ key: "wide", src: picture(12_000, 600, 2), label: "Profile photo of Christopher Alexander Montgomery III", shape: "circle" as const },
	{ key: "tiny", src: picture(40, 40, 3), label: "App icon", maxZoom: 8 },
	{ key: "broken", src: "data:image/heic;base64,AAAAHGZ0eXBoZWlj", label: "Banner" },
]

export const ImageCropWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		cases.map(({ key, ...props }) => ImageCrop(h, { key, props: { ...props, value: null } })),
	)

export const example = { title: "Worst case" }
