import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ActionToolbar } from "../../../../src/ActionToolbar.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { display: "grid", gap: space.md, inlineSize: "min(100%, 40rem)" },
	status: { margin: 0, fontSize: font.sm, color: color.muted, minBlockSize: "1.4em" },
	// arrows that point along the line flip in right-to-left text
	mirror: { scale: { default: null, ":dir(rtl)": "-1 1" } },
})

const icon = <M>(h: Html.H<M>, d: string, mirror = false) =>
	h.svg.attrs({ width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round", "stroke-linejoin": "round", ...sx(mirror && styles.mirror) }).children(h.path.attrs({ d }))

const paths = {
	bold: "M4.5 3h4.25a2.5 2.5 0 0 1 0 5H4.5zM4.5 8h5a2.5 2.5 0 0 1 0 5h-5z",
	italic: "M10 3H6.5M9.5 13H6M8.75 3l-1.5 10",
	strike: "M3 8h10M10.5 4.5C10 3.6 9 3 7.9 3 6.3 3 5 4 5 5.3M5.5 11.5c.5.9 1.5 1.5 2.6 1.5 1.6 0 2.9-1 2.9-2.3",
	code: "M6 4.5 2.5 8 6 11.5M10 4.5l3.5 3.5-3.5 3.5",
	link: "M6.75 9.25a2.5 2.5 0 0 0 3.5 0l2-2a2.5 2.5 0 0 0-3.5-3.5l-.5.5M9.25 6.75a2.5 2.5 0 0 0-3.5 0l-2 2a2.5 2.5 0 0 0 3.5 3.5l.5-.5",
	bullets: "M6 4h7.5M6 8h7.5M6 12h7.5M2.75 4h.01M2.75 8h.01M2.75 12h.01",
	numbers: "M6.5 4H13.5M6.5 8H13.5M6.5 12H13.5M2.5 3l1-.5V5.5M2.5 10.5h1.5l-1.5 2h1.5",
	undo: "M5.5 3 2.5 6l3 3M2.5 6h7a4 4 0 0 1 0 8H8",
}

const Message = UiSchema.TaggedEnum({ Pressed: { value: Schema.String, pressed: Schema.optional(Schema.Boolean) } })

// a comment box's formatting: marks that stay pressed, lists that are one or the other, and undo
export const CommentFormatting = Html.component({
	name: "CommentFormatting",
	model: Schema.Struct({ marks: Schema.Array(Schema.String), list: Schema.NullOr(Schema.String), last: Schema.String }),
	message: Message,
}).make({
	init: () => ({ marks: ["bold"], list: null, last: "" }),
	update: {
		Pressed: ($, { value, pressed }) => {
			if (value === "bullets" || value === "numbers") return $.evolve({ list: pressed === true ? value : null, last: pressed === true ? `${value === "bullets" ? "Bulleted" : "Numbered"} list on` : "List off" })
			if (pressed === undefined) return $.evolve({ last: value === "undo" ? "Undid the last change" : "Opened the link editor" })
			return $.evolve({ marks: (m) => (pressed ? [...m, value] : m.filter((x) => x !== value)), last: `${value[0]!.toUpperCase()}${value.slice(1)} ${pressed ? "on" : "off"}` })
		},
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			ActionToolbar(h, {
				label: "Formatting",
				framed: true,
				onPress: (value, pressed) => Message.Pressed({ value, pressed }),
				items: [
					{ value: "bold", label: "Bold", icon: icon(h, paths.bold), iconOnly: true, shortcut: "mod+b", pressed: model.marks.includes("bold") },
					{ value: "italic", label: "Italic", icon: icon(h, paths.italic), iconOnly: true, shortcut: "mod+i", pressed: model.marks.includes("italic") },
					{ value: "strike", label: "Strikethrough", icon: icon(h, paths.strike), iconOnly: true, shortcut: "mod+shift+x", pressed: model.marks.includes("strike") },
					{ value: "code", label: "Code", icon: icon(h, paths.code), iconOnly: true, shortcut: "mod+e", pressed: model.marks.includes("code") },
					{ kind: "separator" },
					{ value: "bullets", label: "Bulleted list", icon: icon(h, paths.bullets, true), iconOnly: true, pressed: model.list === "bullets" },
					{ value: "numbers", label: "Numbered list", icon: icon(h, paths.numbers, true), iconOnly: true, pressed: model.list === "numbers" },
					{ kind: "separator" },
					{ value: "link", label: "Link", icon: icon(h, paths.link), shortcut: "mod+k" },
					{ kind: "spacer" },
					{ value: "undo", label: "Undo", icon: icon(h, paths.undo, true), iconOnly: true, shortcut: "mod+z" },
				],
			}),
			h.p.attrs({ role: "status", ...sx(styles.status) }).children(model.last),
		),
})

export const example = { title: "Formatting a comment" }
