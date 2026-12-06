import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { GroupHeader } from "../../../../src/GroupHeader.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, density, font, space, stroke } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longTitle } from "../_shared/worst-data.ts"

const styles = stylex.create({
	box: { inlineSize: "min(100%, 30rem)", borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.app },
	add: { paddingInline: space.sm, minBlockSize: density.control, minInlineSize: { default: 0, "@media (pointer: coarse)": density.control }, borderWidth: 0, borderRadius: corner.tag, backgroundColor: "transparent", color: color.muted, fontFamily: "inherit", fontSize: font.xs, cursor: "pointer" },
})

const groups: ReadonlyArray<{ id: string; title: string; count?: number; tone?: "danger" | "accent"; folds: boolean }> = [
	{ id: "long", title: longTitle, count: 1284, tone: "danger", folds: true },
	{ id: "word", title: germanLabel, count: 0, folds: false },
	{ id: "huge", title: "Backlog", count: 1_000_000, folds: true },
	{ id: "one", title: "x", count: 1, folds: false },
	{ id: "rtl", title: "طلبات العملاء المتأخرة", count: 12, tone: "accent", folds: true },
	{ id: "cjk", title: "今週の締め切り 📅", folds: false },
]

const Message = UiSchema.TaggedEnum({ Toggled: { id: Schema.String } })

// a title longer than the row, a word with nowhere to break, counts of 0 and a million, one letter, Arabic, Japanese with no count
export const GroupHeaderWorstCase = Html.component({
	name: "GroupHeaderWorstCase",
	model: Schema.Struct({ closed: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ closed: ["huge"] }),
	update: { Toggled: ($, { id }) => $.evolve({ closed: (list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]) }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.box)).children(
			groups.map((g) =>
				h.div.key(g.id).children(
					GroupHeader(h, {
						title: g.title,
						...(g.count === undefined ? {} : { count: g.count }),
						...(g.tone === undefined ? {} : { tone: g.tone }),
						...(g.folds ? { open: !model.closed.includes(g.id), onToggle: Message.Toggled({ id: g.id }) } : {}),
						end: h.button.attrs({ type: "button", "aria-label": `Add to ${g.title}`, ...sx(styles.add) }).children("Add"),
					}),
				)),
		),
})

export const example = { title: "Worst case" }
