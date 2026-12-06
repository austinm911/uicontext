import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { KeyHints } from "../../../../src/KeyHints.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space, stroke } from "../../../../src/tokens.stylex.ts"
import { germanLabel } from "../_shared/worst-data.ts"

// a narrow panel: four keys for one hint, a long combination spelled out off a Mac, a long label,
// a German compound, Chinese and Arabic labels, and a strip of one hint at the end
const styles = stylex.create({
	stack: { display: "grid", gap: space.lg, inlineSize: "min(100%, 280px)" },
	panel: { borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.popover, backgroundColor: color.panel, overflow: "hidden" },
})

export const KeyHintsWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		h.div.key("long").attrs(sx(styles.panel)).children(KeyHints(h, {
			variant: "bar",
			touch: true,
			mac: false,
			hints: [
				{ keys: ["up", "down", "left", "right"], label: "Move" },
				{ keys: "mod+shift+alt+enter", label: "Open in a new window beside this one" },
				{ keys: "mod+,", label: germanLabel },
				{ keys: "tab", label: "补全" },
				{ keys: "esc", label: "إغلاق" },
			],
		})),
		h.div.key("one").attrs(sx(styles.panel)).children(KeyHints(h, { variant: "bar", align: "end", touch: true, hints: [{ keys: "esc", label: "Close" }] })),
	)

export const example = { title: "Worst case" }
