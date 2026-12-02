import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Kbd } from "../../../../src/Kbd.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	rows: { display: "grid", gap: 10 },
	row: { display: "flex", alignItems: "center", gap: 10, fontSize: font.sm, color: color.muted },
})

// pass `mac` from the platform the browser reports (`isMac()`); screen readers hear the names
export const Platforms = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.rows)).children(
		h.div.attrs(sx(styles.row)).children("Mac", Kbd(h, "mod+shift+p", { mac: true })),
		h.div.attrs(sx(styles.row)).children("Windows and Linux", Kbd(h, "mod+shift+p", { mac: false })),
	)

export const example = { title: "Mac and other platforms", description: "The same keys as ⌘⇧P or Ctrl Shift P. Screen readers hear “Command Shift P”.", order: 1 }
