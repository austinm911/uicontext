import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button, ButtonLink } from "../../../../src/Button.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longFile, longUrl } from "../_shared/worst-data.ts"

// a narrow column: a German compound, a file name, an address with nowhere to break, emoji, Arabic, one letter
const styles = stylex.create({
	column: { display: "grid", gap: space.md, justifyItems: "start", inlineSize: "min(100%, 240px)" },
})

export const ButtonWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.column)).children(
		Button(h, { tone: "primary" }).key("german").children(germanLabel),
		Button(h).key("file").children(`Download ${longFile}`),
		ButtonLink(h, longUrl, { emphasis: "ghost" }).key("url").children(longUrl),
		Button(h, { tone: "success", emphasis: "soft", size: "sm" }).key("emoji").children("🎉 Ship it 🚀"),
		Button(h, { tone: "danger" }).key("rtl").children("حذف المساحة نهائيًا"),
		Button(h, { size: "sm" }).key("one").children("X"),
	)

export const example = { title: "Worst case" }
