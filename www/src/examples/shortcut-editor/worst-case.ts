import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type ShortcutCommand, ShortcutEditor } from "../../../../src/ShortcutEditor.ts"
import { sx } from "../../../../src/Sx.ts"
import { germanLabel, longTitle } from "../_shared/worst-case.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 360px)" } })

// a label that wraps, one long German word, a four-key chord, emoji, Chinese and Arabic, a
// one-letter command, a long group name, two commands on the same keys, one with no shortcut, then
// 100 more
const commands: ReadonlyArray<ShortcutCommand> = [
	{ id: "long", label: longTitle, group: "Issues assigned to me or any team I belong to", default: "mod+shift+alt+ctrl+k" },
	{ id: "german", label: germanLabel, group: "Issues assigned to me or any team I belong to", default: "mod+," },
	{ id: "emoji", label: "🎉 Celebrate", group: "Issues assigned to me or any team I belong to", default: "mod+shift+c" },
	{ id: "cjk", label: "复制链接", group: "Issues assigned to me or any team I belong to", default: "mod+shift+c" },
	{ id: "rtl", label: "الانتقال إلى البريد", group: "Navigation", default: null },
	{ id: "x", label: "X", group: "Navigation", default: "x" },
	...Array.from({ length: 100 }, (_, i) => ({ id: `cmd-${i}`, label: `Go to project ${i + 1}`, group: "Projects", default: i < 9 ? `alt+${i + 1}` : null })),
]

export const ShortcutEditorWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		ShortcutEditor(h, {
			props: {
				id: "keys-worst",
				label: `${germanLabel} und Tastenkürzel`,
				commands,
				value: { german: "mod+shift+alt+ctrl+k", "cmd-0": null },
				reserved: ["mod+w", "mod+t", "mod+n", "mod+q", "mod+r"],
			},
		}),
	)

export const example = { title: "Worst case" }
