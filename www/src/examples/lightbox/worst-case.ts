import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Lightbox, type LightboxItem } from "../../../../src/Lightbox.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { picture } from "../_shared/pictures.ts"
import { cameraFile, christopher, germanLabel, longTitle } from "../_shared/worst-data.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.md, inlineSize: "min(100%, 44rem)" } })

// a panorama, a picture far taller than wide, a tiny one, one that fails to load, captions longer than
// the screen or with nowhere to break, Arabic and Japanese, no caption or credit; then 54 more for the strip
const photos: ReadonlyArray<LightboxItem> = [
	{ id: "pano", src: picture(6000, 600, 1), alt: "The harbor from the headland at sunrise, every boat in the bay", caption: longTitle, credit: `Photo by ${christopher.name}`, width: 6000, height: 600 },
	{ id: "tall", src: picture(400, 4000, 2), alt: "A lighthouse, top to bottom", caption: germanLabel, width: 400, height: 4000 },
	{ id: "tiny", src: picture(16, 16, 3), alt: "A favicon", caption: cameraFile, credit: "x", width: 16, height: 16 },
	{ id: "broken", src: "data:image/png;base64,AAAA", alt: "A photo that didn’t upload", width: 1600, height: 900 },
	{ id: "rtl", src: picture(1600, 1100, 4), alt: "غرفة المعيشة مع أريكة خضراء ونافذة طويلة", caption: "غرفة المعيشة، مواجهة للجنوب", credit: "مكتب الخليج العقاري", width: 1600, height: 1100 },
	{ id: "cjk", src: picture(1600, 1100, 5), alt: "台所と紺色の戸棚", caption: "台所、2025年に改装 🍳", width: 1600, height: 1100 },
	...Array.from({ length: 54 }, (_, i): LightboxItem => ({ id: `p${i}`, src: picture(1600, 900, i), alt: `Photo ${i + 7} of the flat`, width: 1600, height: 900 })),
]

const Message = UiSchema.TaggedEnum({ Viewed: { id: Schema.String } })

export const LightboxWorstCase = Html.component({
	name: "LightboxWorstCase",
	model: Schema.Struct({ seen: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ seen: [] }),
	update: { Viewed: ($, { id }) => $.evolve({ seen: $.model.seen.includes(id) ? $.model.seen : [...$.model.seen, id] }) },
	view: (h) =>
		h.div.attrs(sx(styles.wrap)).children(
			Lightbox(h, {
				key: "worst",
				props: { label: "Photos of the flat, the building and the neighborhood around it", items: photos, columns: 6 },
				onEmit: { ViewedItem: ({ id }) => Message.Viewed({ id }) },
			}),
		),
})

export const example = { title: "Worst case" }
