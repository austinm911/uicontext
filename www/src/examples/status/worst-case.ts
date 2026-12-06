import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { StatusBadge } from "../../../../src/StatusBadge.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel } from "../_shared/worst-case.ts"

// a narrow row of badges that never wrap their words: a German compound, a long status, a huge count, emoji, Chinese, Arabic
const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", gap: space.md, inlineSize: "min(100%, 260px)" },
})

export const StatusWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.row)).children(
		StatusBadge(h, { tone: "warning", label: germanLabel }),
		StatusBadge(h, { tone: "warning", label: "Waiting for approval from the finance team" }),
		StatusBadge(h, { tone: "danger", label: "Failed 1,284 times" }),
		StatusBadge(h, { tone: "success", label: "🚀 Live" }),
		StatusBadge(h, { tone: "info", label: "处理中" }),
		StatusBadge(h, { tone: "neutral", label: "في الانتظار" }),
		StatusBadge(h, { tone: "accent", label: "A" }),
	)

export const example = { title: "Worst case" }
