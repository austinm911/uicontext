import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { AspectImage } from "../../../../src/AspectRatio.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { picture } from "../_shared/pictures.ts"

const styles = stylex.create({
	grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(9rem, 1fr))", gap: space.lg, inlineSize: "min(100%, 40rem)", margin: 0, padding: 0, listStyle: "none" },
})

const cases = [
	// a panorama shown whole, a tall phone shot cropped to a square
	{ key: "wide", ratio: "1", src: picture(4000, 500, 0), alt: "Harbor at dusk", fit: "contain" as const },
	{ key: "tall", ratio: "1", src: picture(500, 2000, 2), alt: "Storefront", fit: "cover" as const },
	// no picture: the alt text is the placeholder, cut to two lines
	{ key: "long", ratio: "1", src: "", alt: "Hand-thrown stoneware serving bowl with a speckled oatmeal glaze, large, seconds (small chip on the foot ring)", fit: "cover" as const },
	{ key: "word", ratio: "1", src: "", alt: "IMG_20250914_183022_HDR_portrait_edited_edited.HEIC", fit: "cover" as const },
	{ key: "rtl", ratio: "1", src: "", alt: "إبريق شاي نحاسي مطروق يدويًا", fit: "cover" as const },
	// decorative and missing: nothing to say
	{ key: "none", ratio: "1", src: "", alt: "", fit: "cover" as const },
]

// a panorama and a tall shot in squares, a long alt text, a file name with nowhere to break, Arabic, no alt at all
export const AspectRatioWorstCase = <M>(h: Html.H<M>) =>
	h.ul.attrs(sx(styles.grid)).children(
		cases.map(({ key, ...image }) => h.li.key(key).children(AspectImage(h, { ...image, shape: "rounded" }))),
	)

export const example = { title: "Worst case" }
