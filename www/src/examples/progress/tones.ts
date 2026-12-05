import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { formatNumber } from "../../../../src/domain/Format.ts"
import { Progress } from "../../../../src/Progress.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ stack: { display: "grid", gap: space.xl, inlineSize: "min(100%, 26rem)" } })

// a plan's limits: quiet while there's room, then a warning, then the limit reached
export const PlanLimits = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		Progress(h, { key: "runs", label: "Automation runs", value: 4210, max: 10000, valueText: `${formatNumber(4210)} of ${formatNumber(10000)}`, size: "sm" }),
		Progress(h, { key: "storage", label: "Storage", value: 8.6, max: 10, valueText: "8.6 of 10 GB", tone: "warning", size: "sm" }),
		Progress(h, { key: "seats", label: "Seats", value: 25, max: 25, valueText: "25 of 25", tone: "danger", size: "sm" }),
	)

export const example = {
	title: "Limits and tones",
	description: "The tone says how close a limit is. Words carry the value when a percentage isn't the clearest.",
	order: 1,
	uses: "domain",
}
