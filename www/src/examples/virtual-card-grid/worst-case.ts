import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"
import { VirtualCardGrid } from "../../../../src/VirtualCardGrid.ts"
import { cameraFile, germanLabel, longFile, longTitle, longUrl } from "../_shared/worst-data.ts"

// 100,000 cards whose names run long, have nowhere to break, are one letter, emoji, Chinese or
// Arabic, some with no place at all; and a grid of one card.

const styles = stylex.create({
	wrap: { display: "grid", gap: space.lg, inlineSize: "100%" },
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
	image: { minBlockSize: 0, backgroundColor: color.raised },
	meta: { display: "grid", gap: space.xxs, paddingBlock: space.sm, paddingInline: space.md, minInlineSize: 0 },
	name: { fontSize: font.sm, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	detail: { fontSize: font.xs, color: color.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
})

const count = 100_000
const names = [longTitle, cameraFile, longFile, longUrl, "x", "🏔️", "王秀英的照片", "صورة العائلة في الحديقة", germanLabel]
const places = ["Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch", "", "東京都", "الرياض", "Reykjavík"]

// a card's details from its number, so 100,000 cards need no data up front
const card = (i: number) => ({ name: names[i % names.length]!, place: places[i % places.length]!, number: (i + 1).toLocaleString("en-US") })

const Message = UiSchema.TaggedEnum({ Resized: { width: Schema.Number } })

export const VirtualCardGridWorstCase = Html.component({
	name: "VirtualCardGridWorstCase",
	model: Schema.Struct({ width: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ width: 0 }),
	update: { Resized: ($, { width }) => $.evolve({ width }) },
	view: (h, model) => {
		const item = (i: number) => {
			const c = card(i)
			return h.figure.attrs(sx(styles.card)).children(
				h.div.attrs({ role: "img", "aria-label": c.place === "" ? c.name : `${c.name}, ${c.place}`, ...sx(styles.image) }),
				h.figcaption.attrs(sx(styles.meta)).children(
					h.span.attrs({ dir: "auto", ...sx(styles.name) }).children(c.name),
					h.span.attrs({ dir: "auto", ...sx(styles.detail) }).children(c.place === "" ? `No. ${c.number}` : `${c.place} · No. ${c.number}`),
				),
			)
		}
		return h.div.attrs(sx(styles.wrap)).children(
			VirtualCardGrid(h, { key: "many", label: "Photos", count, width: model.width, onResize: (width) => Message.Resized({ width }), minWidth: 160, rowHeight: 180, height: "400px", item }),
			VirtualCardGrid(h, { key: "one", label: "Shared with you", count: 1, width: model.width, onResize: (width) => Message.Resized({ width }), minWidth: 160, rowHeight: 180, height: "200px", item }),
		)
	},
})

export const example = { title: "Worst case" }
