import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ProgressCircle } from "../../../../src/Progress.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ row: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.xxl } })

export const Rings = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.row)).children(
		ProgressCircle(h, { key: "setup", label: "Workspace setup", value: 3, max: 5, valueText: "3 of 5 steps", size: "lg", tone: "success" }),
		ProgressCircle(h, { key: "sync", label: "Syncing calendar", value: 42 }),
		ProgressCircle(h, { key: "index", label: "Indexing the repository", value: null }),
		// small enough for a row of text: the label stays, for a screen reader
		ProgressCircle(h, { key: "upload", label: "Uploading roadmap.pdf", value: 71, size: "sm", showLabel: false }),
	)

export const example = { title: "Progress circle", description: "A ring for cards and rows. A small one keeps its label for screen readers only.", order: 2 }
