import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { DeliverableViewer } from "../../../../src/kit/Deliverable.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner } from "../../../../src/tokens.stylex.ts"
import { comparison } from "./files.ts"

export const example = {
	title: "A spreadsheet",
	description: "Column letters, row numbers and a frozen header, the agent's best pick marked, and the sheets as tabs. Zoom scales the grid.",
	order: 2,
	stage: "fill",
}

const styles = stylex.create({ frame: { width: "100%", height: 360, borderRadius: corner.card, overflow: "hidden", borderWidth: 1, borderStyle: "solid", borderColor: color.line } })

export const Comparison = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(DeliverableViewer(h, {
		props: { id: "vendors", name: "Vendor-Comparison.xlsx", content: comparison, closable: false },
		onEmit: { RequestedClose: () => undefined, RequestedDownload: () => undefined, RequestedExpand: () => undefined },
	}))
