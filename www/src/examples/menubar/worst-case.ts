import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import type { MenuEntry } from "../../../../src/Menu.ts"
import { Menubar, menubarClosed, MenubarState } from "../../../../src/Menubar.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longFile } from "../_shared/worst-case.ts"

const styles = stylex.create({ stack: { display: "grid", gap: space.lg, inlineSize: "min(100%, 28rem)" } })

// 60 recent files to scroll through, the first with a long name
const recent: ReadonlyArray<Exclude<MenuEntry, { readonly _tag: "Submenu" }>> = [
	{ _tag: "Item", value: "recent:0", label: longFile },
	...Array.from({ length: 59 }, (_, i): Exclude<MenuEntry, { readonly _tag: "Submenu" }> => ({ _tag: "Item", value: `recent:${i + 1}`, label: `Untitled ${i + 2}` })),
]

const file: ReadonlyArray<MenuEntry> = [
	{ _tag: "Item", value: "new", label: "New", shortcut: "mod+n" },
	{ _tag: "Submenu", value: "recent", label: "Open recent", entries: recent },
	{ _tag: "Item", value: "export", label: "Export as PDF, Word, Markdown or plain text…", shortcut: "mod+shift+alt+e" },
]
const one: ReadonlyArray<MenuEntry> = [{ _tag: "Item", value: "about", label: "About" }]

// nine menus in a narrow bar, so it scrolls; one long German name; emoji, Chinese and Arabic; a
// one-letter name; a disabled menu
const menus = [
	{ name: "File", entries: file },
	{ name: germanLabel, entries: one },
	{ name: "Edit", entries: one },
	{ name: "🎨 Format", entries: one },
	{ name: "视图", entries: one },
	{ name: "X", entries: one },
	{ name: "Arrange", entries: one, disabled: true },
	{ name: "Window", entries: one },
	{ name: "Help", entries: one },
]

const Message = UiSchema.TaggedEnum({ ChangedLtr: { state: MenubarState }, ChangedRtl: { state: MenubarState } })

export const MenubarWorstCase = Html.component({
	name: "MenubarWorstCase",
	model: Schema.Struct({ ltr: MenubarState, rtl: MenubarState }),
	message: Message,
}).make({
	init: () => ({ ltr: menubarClosed, rtl: menubarClosed }),
	update: {
		ChangedLtr: ($, { state }) => $.evolve({ ltr: state }),
		ChangedRtl: ($, { state }) => $.evolve({ rtl: state }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.stack)).children(
			Menubar(h, {
				key: "ltr",
				label: "Document",
				framed: true,
				menus,
				state: model.ltr,
				onStateChange: (state) => Message.ChangedLtr({ state }),
				onSelect: () => undefined,
			}),
			h.div.attrs({ dir: "rtl" }).children(
				Menubar(h, {
					key: "rtl",
					label: "المستند",
					framed: true,
					menus: [
						{ name: "ملف", entries: [{ _tag: "Item", value: "new", label: "جديد", shortcut: "mod+n" }, { _tag: "Item", value: "print", label: "طباعة…", shortcut: "mod+p" }] },
						{ name: "تحرير", entries: [{ _tag: "Item", value: "undo", label: "تراجع", shortcut: "mod+z" }] },
						{ name: "عرض", entries: one },
					],
					state: model.rtl,
					onStateChange: (state) => Message.ChangedRtl({ state }),
					onSelect: () => undefined,
				}),
			),
		),
})

export const example = { title: "Worst case" }
