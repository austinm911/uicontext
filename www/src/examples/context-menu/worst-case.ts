import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ContextMenu, contextMenuClosed, ContextMenuState } from "../../../../src/ContextMenu.ts"
import type { MenuEntry } from "../../../../src/Menu.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, density, font, space, stroke } from "../../../../src/tokens.stylex.ts"
import { cameraFile, germanLabel, longFile } from "../_shared/worst-case.ts"

const styles = stylex.create({
	list: {
		display: "grid",
		inlineSize: "min(100%, 24rem)",
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
		padding: space.xs,
	},
	row: { display: "flex", alignItems: "center", gap: space.md, minBlockSize: density.control, paddingInline: space.md, borderRadius: `calc(${corner.card} - 4px)`, fontSize: font.base, cursor: "default", userSelect: "none" },
	name: { flexGrow: 1, minInlineSize: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	meta: { flexShrink: 0, fontSize: font.sm, color: color.muted, fontVariantNumeric: "tabular-nums" },
})

// a name with spaces, one with none, a one-letter name, emoji, Chinese and Arabic
const files = [
	{ id: "deck", name: longFile, size: "1,284.6 MB" },
	{ id: "photo", name: cameraFile, size: "48 MB" },
	{ id: "x", name: "x", size: "0 B" },
	{ id: "party", name: "🎉🎉 Offsite photos 🎉🎉.zip", size: "2.1 GB" },
	{ id: "cjk", name: "第三季度销售报告（最终版）.xlsx", size: "96 KB" },
	{ id: "rtl", name: "تقرير المبيعات الربع السنوي.pdf", size: "318 KB" },
]

// 30 folders to scroll through
const folders: ReadonlyArray<Exclude<MenuEntry, { readonly _tag: "Submenu" }>> = Array.from({ length: 30 }, (_, i) => ({ _tag: "Item", value: `move:${i}`, label: `Folder ${i + 1}` }))

const entries: ReadonlyArray<MenuEntry> = [
	{ _tag: "Item", value: "open", label: "Open with the default app for this kind of file", shortcut: "enter" },
	{ _tag: "Item", value: "notify", label: germanLabel },
	{ _tag: "Checkbox", value: "star", label: "⭐ Starred", checked: true },
	{ _tag: "Submenu", value: "move", label: "Move to", entries: folders },
	{ _tag: "Separator" },
	{ _tag: "Item", value: "trash", label: "Move to trash", tone: "danger", shortcut: "mod+shift+alt+backspace" },
]

const Message = UiSchema.TaggedEnum({ ChangedMenu: { menu: ContextMenuState } })

export const ContextMenuWorstCase = Html.component({
	name: "ContextMenuWorstCase",
	model: Schema.Struct({ menu: ContextMenuState }),
	message: Message,
}).make({
	init: () => ({ menu: contextMenuClosed }),
	update: { ChangedMenu: ($, { menu }) => $.evolve({ menu }) },
	view: (h, { menu }) =>
		ContextMenu(h, {
			state: menu,
			onStateChange: (next) => Message.ChangedMenu({ menu: next }),
			entries,
			onSelect: () => undefined,
			view: (area) =>
				h.div.attrs({ role: "list", "aria-label": "Files", ...sx(styles.list) }).children(
					files.map((file) =>
						area(h.div.key(file.id).attrs({ role: "listitem", "aria-label": file.name }), file.id, styles.row).children(
							h.span.attrs(sx(styles.name)).children(file.name),
							h.span.attrs(sx(styles.meta)).children(file.size),
						)),
				),
		}),
})

export const example = { title: "Worst case" }
