import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../../../Sx.ts"
import { color, font, space } from "../../../tokens.stylex.ts"
import { frame } from "../../shared/Frame.ts"

// The layout every page of the assistant shares: a heading, the page's work in the main column, and
// the day (approvals, calendar) in a side column that stacks below on narrow screens.

const stacked = "@container (max-width: 880px)"
const narrow = "@container (max-width: 640px)"
const styles = stylex.create({
	heading: { display: "grid", gap: space.sm, paddingTop: { default: space.xxl, [narrow]: space.xl }, paddingBottom: space.lg,
		paddingInline: { default: space.xl, [narrow]: space.lg } },
	date: { margin: 0, fontSize: font.sm, fontWeight: 500, color: color.muted },
	title: { margin: 0, fontSize: { default: font.xxl, [narrow]: font.xl }, lineHeight: 1.2, fontWeight: 600, letterSpacing: "-0.02em" },
	column: { display: "flex", flexDirection: "column" },
	layout: { flexGrow: 1, display: "grid", gridTemplateColumns: { default: "minmax(0, 1.35fr) minmax(17rem, 1fr)", [stacked]: "minmax(0, 1fr)" }, minWidth: 0,
		borderTopWidth: 1, borderTopStyle: "solid", borderTopColor: color.line },
	main: { display: "grid", alignContent: "start", gap: space.lg, minWidth: 0, padding: { default: space.xl, [narrow]: space.lg } },
	aside: { display: "grid", alignContent: "start", gap: space.xl, minWidth: 0, padding: { default: space.xl, [narrow]: space.lg }, backgroundColor: color.app,
		borderInlineStartWidth: { default: 1, [stacked]: 0 }, borderInlineStartStyle: "solid", borderInlineStartColor: color.line,
		borderBlockStartWidth: { default: 0, [stacked]: 1 }, borderBlockStartStyle: "solid", borderBlockStartColor: color.line },
})

export const DayLayout = <M, const Main extends View.Input<M, unknown>, const Aside extends View.Input<M, unknown>>(h: Html.H<M>, options: {
	readonly date: string
	readonly title: string
	readonly hint?: string | undefined
	readonly main: Main
	readonly aside: Aside
}) => h.div.attrs(sx(frame.scroll, styles.column)).children(
	h.div.attrs(sx(styles.heading)).children(
		h.p.attrs(sx(styles.date)).children(options.date),
		h.h1.attrs(sx(styles.title)).children(options.title),
		options.hint !== undefined && h.p.attrs(sx(frame.hint)).children(options.hint),
	),
	h.div.attrs(sx(styles.layout)).children(
		h.div.attrs(sx(styles.main)).children(options.main),
		h.aside.attrs({ "aria-label": "Your day", ...sx(styles.aside) }).children(options.aside),
	),
)
