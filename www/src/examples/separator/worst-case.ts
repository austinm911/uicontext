import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Separator } from "../../../../src/Separator.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { germanLabel } from "../_shared/worst-data.ts"

const styles = stylex.create({
	wrap: { display: "grid", gap: space.md, inlineSize: "min(100%, 22rem)" },
	footer: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.md, fontSize: font.sm, color: color.muted },
})

// a German word with no break, a long phrase, Arabic, Japanese, 1,284 unread, one letter; a footer row that wraps
export const SeparatorWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		Separator(h, { label: germanLabel }),
		Separator(h, { label: "Thursday, 14 September 2031 at 23:59 Pacific Daylight Time" }),
		Separator(h, { label: "أمس" }),
		Separator(h, { label: "または" }),
		Separator(h, { label: "1,284 new messages since you were last here", align: "start", tone: "accent" }),
		Separator(h, { label: "x" }),
		h.div.attrs(sx(styles.footer)).children(
			"10,000 replies",
			Separator(h, { orientation: "vertical", decorative: true }),
			"Aleksandra Wiśniewska-Kowalczyk and 1,283 others",
			Separator(h, { orientation: "vertical", decorative: true }),
			"Last reply in 2031",
		),
	)

export const example = { title: "Worst case" }
