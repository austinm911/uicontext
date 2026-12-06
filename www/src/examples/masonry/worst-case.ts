import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Masonry } from "../../../../src/Masonry.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"
import { picture } from "../_shared/pictures.ts"
import { cameraFile, longTitle } from "../_shared/worst-case.ts"

const styles = stylex.create({
	wrap: { inlineSize: "100%" },
	card: { margin: 0, display: "grid", gridTemplateRows: "minmax(0, 1fr) auto", blockSize: "100%", overflow: "hidden", borderRadius: corner.card, backgroundColor: color.raised },
	image: { display: "block", inlineSize: "100%", blockSize: "100%", objectFit: "cover" },
	caption: { display: "grid", alignContent: "center", blockSize: 44, paddingInline: space.md, fontSize: font.sm, color: color.fg },
	name: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 500 },
	by: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: font.xs, color: color.muted },
	note: { display: "grid", alignContent: "start", gap: space.xs, blockSize: "100%", padding: space.md, boxSizing: "border-box", overflow: "hidden", fontSize: font.sm, color: color.fg },
})

// a panorama, a 1:5 phone strip, a square with a 120-character title, a note with no picture, a name with no spaces, Arabic, Chinese
const photos = [
	{ id: "pano", title: "Fjord panorama, stitched from 14 frames", by: "Aleksandra Wiśniewska-Kowalczyk", w: 4000, h: 500 },
	{ id: "strip", title: "Lighthouse stairwell", by: "J", w: 400, h: 2000 },
	{ id: "long", title: longTitle, by: "Christopher Alexander Montgomery III", w: 1200, h: 1200 },
	{ id: "note", title: "No picture: a text note pinned to the board, which only says how many lines it holds and nothing else at all.", by: "🦊 Fox", w: 0, h: 0 },
	{ id: "file", title: cameraFile, by: "Đặng Thị Ngọc Hân", w: 1080, h: 1350 },
	{ id: "rtl", title: "غروب الشمس فوق الكثبان الرملية", by: "ليلى عبد الله", w: 1600, h: 1000 },
	{ id: "cjk", title: "夜市的灯笼", by: "王秀英", w: 1000, h: 1250 },
	{ id: "dot", title: "x", by: "x", w: 1000, h: 1000 },
]

export const MasonryWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		Masonry(h, {
			label: "Moodboard",
			items: photos.map((p) => (p.w === 0 ? { key: p.id, ratio: 0, extra: 120 } : { key: p.id, ratio: p.h / p.w, extra: 44 })),
			item: (_, i) => {
				const p = photos[i]!
				if (p.w === 0) {
					return h.div.attrs(sx(styles.note)).children(h.span.attrs({ dir: "auto", ...sx(styles.name) }).children(p.by), h.span.attrs({ dir: "auto" }).children(p.title))
				}
				return h.figure.attrs(sx(styles.card)).children(
					h.img.attrs({ src: picture(p.w, p.h, i), alt: p.title, loading: "lazy", width: String(p.w), height: String(p.h), ...sx(styles.image) }),
					h.figcaption.attrs(sx(styles.caption)).children(
						h.span.attrs({ dir: "auto", title: p.title, ...sx(styles.name) }).children(p.title),
						h.span.attrs({ dir: "auto", ...sx(styles.by) }).children(p.by),
					),
				)
			},
		}),
	)

export const example = { title: "Worst case", stage: "fill" }
