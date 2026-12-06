import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ContextMeter } from "../../../../src/chat/ContextMeter.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", gap: space.xxl, alignItems: "center" },
	case: { display: "grid", gap: space.xs, justifyItems: "start" },
	label: { margin: 0, color: color.faint, fontSize: font.xs },
})

const cases = [
	{ key: "empty", label: "Nothing yet", usage: { limit: 200_000, system: 0, files: 0, conversation: 0 } },
	{ key: "one", label: "One token", usage: { limit: 200_000, system: 0, files: 0, conversation: 1 } },
	{ key: "huge", label: "A 10M window", usage: { limit: 10_000_000, system: 1_284, files: 9_870_000, conversation: 4 } },
	{ key: "over", label: "Past the limit", usage: { limit: 128_000, system: 12_400, files: 99_999, conversation: 61_900 } },
	{ key: "none", label: "No limit known", usage: { limit: 0, system: 2_100, files: 0, conversation: 900 } },
] as const

// empty, a single token, a part too small to see beside one that fills the window, more used than the
// window holds, and a limit of 0
export const ContextMeterWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.row)).children(
		...cases.map((c) => h.div.key(c.key).attrs(sx(styles.case)).children(
			h.p.attrs(sx(styles.label)).children(c.label),
			ContextMeter(h, { key: c.key, props: { usage: c.usage } }),
		)),
	)

export const example = { title: "Worst case" }
