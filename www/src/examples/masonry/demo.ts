import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Masonry } from "../../../../src/Masonry.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"
import { picture } from "../_shared/pictures.ts"

const styles = stylex.create({
	wrap: { inlineSize: "100%" },
	card: { margin: 0, display: "grid", gridTemplateRows: "minmax(0, 1fr) auto", blockSize: "100%", overflow: "hidden", borderRadius: corner.card, backgroundColor: color.raised },
	image: { display: "block", inlineSize: "100%", blockSize: "100%", objectFit: "cover" },
	caption: { display: "grid", alignContent: "center", blockSize: 44, paddingInline: space.md, fontSize: font.sm, color: color.fg },
	name: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 500 },
	by: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: font.xs, color: color.muted },
})

const photos = [
	{ id: "p1", title: "Dawn over Lofoten", by: "Ines Duarte", w: 1200, h: 1600 },
	{ id: "p2", title: "Harbour, low tide", by: "Kenji Mori", w: 1600, h: 1000 },
	{ id: "p3", title: "Salt flats", by: "Ada Okafor", w: 1200, h: 1200 },
	{ id: "p4", title: "Lavender rows, Valensole", by: "Priya Raman", w: 1000, h: 1500 },
	{ id: "p5", title: "Rice terraces at noon", by: "Tomas Berg", w: 1600, h: 900 },
	{ id: "p6", title: "Fog in the pines", by: "Jo Lovelace", w: 1080, h: 1350 },
	{ id: "p7", title: "Dune ridge", by: "Rafael Costa", w: 1500, h: 1000 },
	{ id: "p8", title: "Glacier lagoon", by: "Ben Okafor", w: 1200, h: 1800 },
	{ id: "p9", title: "Orchard in bloom", by: "Mira Haas", w: 1400, h: 1050 },
	{ id: "p10", title: "Night market lanterns", by: "Lin Zhao", w: 1000, h: 1250 },
	{ id: "p11", title: "Cliff path, Algarve", by: "Ines Duarte", w: 1600, h: 1067 },
	{ id: "p12", title: "Tide pools", by: "Kenji Mori", w: 1200, h: 1500 },
]

// a photo library: pictures of every shape, each with its title and who took it
export const PhotoWall = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		Masonry(h, {
			label: "Photos",
			items: photos.map((p) => ({ key: p.id, ratio: p.h / p.w, extra: 44 })),
			item: (_, i) => {
				const p = photos[i]!
				return h.figure.attrs(sx(styles.card)).children(
					h.img.attrs({ src: picture(p.w, p.h, i), alt: p.title, loading: "lazy", width: String(p.w), height: String(p.h), ...sx(styles.image) }),
					h.figcaption.attrs(sx(styles.caption)).children(h.span.attrs(sx(styles.name)).children(p.title), h.span.attrs(sx(styles.by)).children(p.by)),
				)
			},
		}),
	)

export const example = { title: "A photo library", stage: "fill" }
