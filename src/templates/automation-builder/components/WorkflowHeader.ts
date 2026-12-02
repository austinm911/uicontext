import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../../../Sx.ts"
import { color, font, motion, radius, space } from "../../../tokens.stylex.ts"
import { frame } from "../../shared/Frame.ts"
import { statusLabel, type WorkflowStatus } from "../domain/Workflow.ts"
import { runsHref, workflowHref } from "../routes.ts"

// A workflow's heading, shared by its editor and its run history: the name, what it does, its
// status, and the two tabs between them.

const narrow = "@container (max-width: 640px)"
const styles = stylex.create({
	head: { display: "flex", flexWrap: "wrap", alignItems: "end", justifyContent: "space-between", gap: space.md,
		paddingTop: space.lg, paddingInline: { default: space.xl, [narrow]: space.lg },
		borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	text: { display: "grid", gap: space.xs, minWidth: 0, paddingBottom: space.sm },
	titleRow: { display: "flex", alignItems: "center", gap: space.md, minWidth: 0 },
	tabs: { display: "flex", gap: space.lg, alignSelf: "end" },
	tab: { display: "inline-flex", alignItems: "center", gap: space.xs, paddingBlock: space.sm, color: { default: color.muted, ":hover": color.fg },
		fontSize: font.sm, fontWeight: 500, textDecoration: "none", borderBottomWidth: 2, borderBottomStyle: "solid", borderBottomColor: "transparent",
		marginBottom: -1, transitionProperty: "color, border-color", transitionDuration: motion.fast, transitionTimingFunction: motion.ease,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` }, borderTopLeftRadius: radius.sm, borderTopRightRadius: radius.sm },
	current: { color: color.fg, borderBottomColor: color.fg },
	count: { color: color.faint, fontVariantNumeric: "tabular-nums" },
	on: { color: color.success },
})

export const WorkflowHeader = <M, const A extends View.Input<M, unknown> = never>(h: Html.H<M>, options: {
	readonly id: string
	readonly title: string
	readonly description: string
	readonly status: WorkflowStatus
	readonly tab: "editor" | "runs"
	readonly runs?: number | undefined
	readonly aside?: A
}) => h.div.attrs(sx(styles.head)).children(
	h.div.attrs(sx(styles.text)).children(
		h.div.attrs(sx(styles.titleRow)).children(
			h.h1.attrs(sx(frame.title)).children(options.title),
			h.span.attrs(sx(frame.pill, options.status === "on" && styles.on)).children(statusLabel[options.status]),
		),
		h.p.attrs(sx(frame.hint)).children(options.description),
	),
	h.nav.attrs({ "aria-label": "Workflow", ...sx(styles.tabs) }).children(
		h.a.attrs({ href: workflowHref(options.id), "aria-current": options.tab === "editor" ? "page" : undefined, ...sx(styles.tab, options.tab === "editor" && styles.current) })
			.children("Editor"),
		h.a.attrs({ href: runsHref(options.id), "aria-current": options.tab === "runs" ? "page" : undefined, ...sx(styles.tab, options.tab === "runs" && styles.current) })
			.children("Run history", options.runs !== undefined && h.span.attrs(sx(styles.count)).children(String(options.runs))),
		options.aside,
	),
)
