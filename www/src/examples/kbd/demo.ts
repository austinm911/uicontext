import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Kbd } from "../../../../src/Kbd.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	list: { display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", alignItems: "center", columnGap: space.xl, rowGap: space.md, inlineSize: "min(100%, 22rem)", margin: 0 },
	term: { margin: 0, fontSize: font.base, color: color.fg },
	keys: { margin: 0, display: "flex", gap: space.xs, alignItems: "center", color: color.faint, fontSize: font.xs },
})

const shortcuts = [
	{ action: "Search", keys: ["mod+k"] },
	{ action: "Create an issue", keys: ["c"] },
	{ action: "Go to inbox", keys: ["g", "i"] },
	{ action: "Send a reply", keys: ["mod+enter"] },
	{ action: "Command menu", keys: ["mod+shift+p"] },
]

// a sequence (G then I) is two keycaps; a chord (⌘K) is one group
export const ShortcutList = <M>(h: Html.H<M>) =>
	h.dl.attrs(sx(styles.list)).children(
		shortcuts.flatMap((shortcut) => [
			h.dt.key(`${shortcut.action}:t`).attrs(sx(styles.term)).children(shortcut.action),
			h.dd.key(`${shortcut.action}:d`).attrs(sx(styles.keys)).children(
				...shortcut.keys.flatMap((keys, i) => (i === 0 ? [Kbd(h, keys)] : ["then", Kbd(h, keys)])),
			),
		]),
	)

export const example = { title: "A shortcut list" }
