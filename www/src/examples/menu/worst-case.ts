import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Menu, MenuPreview, type MenuEntry } from "../../../../src/Menu.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longTitle, worstActors } from "../_shared/worst-case.ts"

const styles = stylex.create({
	stack: { display: "grid", justifyItems: "center", gap: space.xl },
})

// 40 projects to scroll through
const projects: ReadonlyArray<Exclude<MenuEntry, { readonly _tag: "Submenu" }>> = Array.from({ length: 40 }, (_, i) => ({ _tag: "Item", value: `move:${i}`, label: `Project ${i + 1}` }))

// a label that wraps, one long German word, emoji, Chinese and Arabic, a long shortcut, a radio
// group of hard names, a one-letter item and a submenu of 40
const entries: ReadonlyArray<MenuEntry> = [
	{ _tag: "Item", value: "rename", label: longTitle, shortcut: "mod+shift+alt+r" },
	{ _tag: "Item", value: "notify", label: germanLabel, description: "Wählen Sie, worüber wir Sie benachrichtigen." },
	{ _tag: "Item", value: "react", label: "🎉 React" },
	{ _tag: "Item", value: "copy", label: "复制链接" },
	{ _tag: "Item", value: "share", label: "مشاركة مع الفريق" },
	{ _tag: "Submenu", value: "move", label: "Move to", entries: [{ _tag: "Label", label: "40 projects" }, ...projects] },
	{ _tag: "Separator" },
	{
		_tag: "Radio",
		group: "assignee",
		label: "Assignee",
		value: worstActors[0]?.id ?? null,
		options: worstActors.map((actor) => ({ value: actor.id, label: actor.name })),
	},
	{ _tag: "Separator" },
	{ _tag: "Item", value: "x", label: "X", disabled: true },
	{ _tag: "Item", value: "delete", label: "Delete permanently, with 1,284 comments", tone: "danger", shortcut: "mod+backspace" },
]

export const MenuWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		Menu(h, { props: { label: "Actions for Aleksandra Wiśniewska-Kowalczyk’s quarterly report", entries } }),
		MenuPreview(h, { entries, highlighted: "rename" }),
	)

export const example = { title: "Worst case" }
