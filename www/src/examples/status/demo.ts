import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { StatusBadge } from "../../../../src/StatusBadge.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.lg, inlineSize: "min(100%, 32rem)" },
	row: { display: "flex", flexWrap: "wrap", gap: space.md },
})

export const RunStatuses = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		h.div.attrs(sx(styles.row)).children(
			StatusBadge(h, { tone: "neutral", label: "Queued" }),
			StatusBadge(h, { tone: "info", label: "Running" }),
			StatusBadge(h, { tone: "warning", label: "Waiting for approval" }),
			StatusBadge(h, { tone: "success", label: "Succeeded" }),
			StatusBadge(h, { tone: "danger", label: "Failed" }),
		),
	)

export const example = { title: "Run statuses" }
