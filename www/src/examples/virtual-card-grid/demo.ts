import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"
import { VirtualCardGrid } from "../../../../src/VirtualCardGrid.ts"

const styles = stylex.create({
	wrap: { display: "grid", gap: space.sm, inlineSize: "100%" },
	bar: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.md, fontSize: font.sm, color: color.muted, fontVariantNumeric: "tabular-nums" },
	jump: { display: "flex", gap: space.xs },
	card: {
		display: "grid",
		gridTemplateRows: "minmax(0, 1fr) auto",
		margin: 0,
		blockSize: "100%",
		overflow: "hidden",
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
	},
	image: { minBlockSize: 0, backgroundImage: "linear-gradient(160deg, color-mix(in srgb, var(--tone) 35%, white), var(--tone))" },
	meta: { display: "grid", gap: 2, paddingBlock: space.sm, paddingInline: space.md },
	name: { fontSize: font.sm, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	detail: { fontSize: font.xs, color: color.muted, fontVariantNumeric: "tabular-nums" },
	button: {
		paddingBlock: space.xs,
		minBlockSize: { default: 0, "@media (pointer: coarse)": 44 },
		minInlineSize: { default: 0, "@media (pointer: coarse)": 44 },
		paddingInline: space.sm,
		borderWidth: stroke.control,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.control,
		backgroundColor: color.panel,
		color: color.fg,
		fontFamily: "inherit",
		fontSize: font.xs,
		cursor: "pointer",
	},
})

const count = 4_800
const tones = ["#f97316", "#38bdf8", "#a855f7", "#fb7185", "#84cc16", "#94a3b8"]
const places = ["Lisbon", "Kyoto", "Oaxaca", "Tromsø", "Cape Town", "Hobart", "Reykjavík", "Valparaíso"]
// a photo's details from its number, so 4,800 cards need no data up front
const photo = (i: number) => ({
	name: `IMG_${String(2041 + i).padStart(5, "0")}.heic`,
	place: places[i % places.length] ?? "",
	date: `${(i % 28) + 1} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun"][Math.floor(i / 28) % 6]} 2026`,
	tone: tones[i % tones.length] ?? "",
})

const Message = UiSchema.TaggedEnum({ Resized: { width: Schema.Number }, Jumped: { index: Schema.Number } })

// a photo library of 4,800 pictures: only the cards near the view are drawn
export const PhotoLibrary = Html.component({
	name: "PhotoLibrary",
	model: Schema.Struct({ width: Schema.Number, jump: Schema.optional(Schema.Number) }),
	message: Message,
}).make({
	init: () => ({ width: 0 }),
	update: {
		Resized: ($, { width }) => $.evolve({ width }),
		Jumped: ($, { index }) => $.evolve({ jump: index }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			h.div.attrs(sx(styles.bar)).children(
				h.span.attrs({ dir: "auto" }).children(`${count.toLocaleString("en-US")} photos`),
				h.div.attrs(sx(styles.jump)).children(
					h.button.attrs({ type: "button", ...sx(styles.button) }).on("click", Message.Jumped({ index: 0 })).children("First"),
					h.button.attrs({ type: "button", ...sx(styles.button) }).on("click", Message.Jumped({ index: 2_400 })).children("Middle"),
					h.button.attrs({ type: "button", ...sx(styles.button) }).on("click", Message.Jumped({ index: count - 1 })).children("Last"),
				),
			),
			VirtualCardGrid(h, {
				key: "photos",
				label: "Photos",
				count,
				width: model.width,
				onResize: (width) => Message.Resized({ width }),
				minWidth: 180,
				rowHeight: 200,
				height: "440px",
				...(model.jump === undefined ? {} : { scrollToIndex: model.jump }),
				item: (i) => {
					const p = photo(i)
					return h.figure.attrs(sx(styles.card)).children(
						h.div.attrs({ role: "img", "aria-label": `${p.place}, ${p.date}`, ...sx(styles.image) }).style({ "--tone": p.tone }),
						h.figcaption.attrs(sx(styles.meta)).children(h.span.attrs(sx(styles.name)).children(p.name), h.span.attrs(sx(styles.detail)).children(`${p.place} · ${p.date}`)),
					)
				},
			}),
		),
})

export const example = { title: "A photo library" }
