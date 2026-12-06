import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Kbd } from "../../../../src/Kbd.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { germanLabel } from "../_shared/worst-case.ts"

// a narrow list: five keys at once spelled out off a Mac, a long key name, the plus key, a key
// from another keyboard, a three-step sequence, and actions in German, Chinese and Arabic
const styles = stylex.create({
	list: { display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", alignItems: "center", columnGap: space.lg, rowGap: space.md, inlineSize: "min(100%, 300px)", margin: 0 },
	term: { margin: 0, fontSize: font.sm, color: color.fg, overflowWrap: "anywhere" },
	keys: { margin: 0, display: "flex", flexWrap: "wrap", justifyContent: "end", gap: space.xs, alignItems: "center", color: color.faint, fontSize: font.xs },
})

const shortcuts: ReadonlyArray<{ readonly action: string; readonly keys: ReadonlyArray<string>; readonly mac?: boolean }> = [
	{ action: "Move the line to the next window", keys: ["mod+ctrl+alt+shift+arrowright"], mac: false },
	{ action: germanLabel, keys: ["mod+,"] },
	{ action: "Zoom in", keys: ["mod++"] },
	{ action: "Scroll a page", keys: ["PageDown"], mac: false },
	{ action: "Insert ß", keys: ["alt+ß"] },
	{ action: "Go to the triage queue", keys: ["g", "t", "q"] },
	{ action: "新建任务", keys: ["c"] },
	{ action: "إرسال الرد", keys: ["mod+enter"], mac: false },
]

export const KbdWorstCase = <M>(h: Html.H<M>) =>
	h.dl.attrs(sx(styles.list)).children(
		shortcuts.flatMap((shortcut) => [
			h.dt.key(`${shortcut.action}:t`).attrs(sx(styles.term)).children(shortcut.action),
			h.dd.key(`${shortcut.action}:d`).attrs(sx(styles.keys)).children(
				...shortcut.keys.flatMap((keys, i) => {
					const kbd = Kbd(h, keys, shortcut.mac === undefined ? {} : { mac: shortcut.mac })
					return i === 0 ? [kbd] : ["then", kbd]
				}),
			),
		]),
	)

export const example = { title: "Worst case" }
