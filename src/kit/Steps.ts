import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { RunStatus } from "../domain/Run.ts"
import { Ring } from "../Glyph.ts"
import { sx } from "../Sx.ts"
import { color, font, motion, radius, space } from "../tokens.stylex.ts"

// K-STEPS and K-CHECKLIST: what an agent did and what it plans to do.
//
// Steps: each tool call, command or app action as a card (a native <details>, collapsed by default)
// with its input, result and duration. Checklist: a live plan the agent edits in place.

export interface Step {
	readonly id: string
	/** what ran, in words: "Searched Gmail", "Ran tests" */
	readonly title: string
	/** the domain's run status: a step is one execution */
	readonly status: RunStatus
	/** the call's input and result, already formatted (often JSON) */
	readonly input?: string
	readonly result?: string
	/** already formatted: "1.2s" */
	readonly duration?: string
}

export interface ChecklistItem {
	readonly id: string
	readonly label: string
	// A plan item is work to do, not an execution: it has no queue, no failure and no refusal, only
	// whether it has been started and finished. So it keeps its own words, not RunStatus.
	readonly status: "not-started" | "in-progress" | "done"
}

const styles = stylex.create({
	list: { display: "flex", flexDirection: "column", gap: space.xs, margin: 0, padding: 0, listStyle: "none" },
	// a quiet timeline: each step is a row with its status icon; a hairline connects the icons
	timeline: { display: "flex", flexDirection: "column", margin: 0, padding: 0, listStyle: "none" },
	step: { position: "relative" },
	connector: {
		"::before": {
			content: '""',
			position: "absolute",
			insetInlineStart: 14.5,
			top: 26,
			bottom: -6,
			width: 1,
			backgroundColor: color.line,
		},
	},
	card: { borderRadius: radius.md },
	summary: {
		display: "flex",
		alignItems: "center",
		gap: space.md,
		minHeight: 32,
		paddingInline: space.md,
		paddingBlock: space.sm,
		boxSizing: "border-box",
		fontSize: font.sm,
		cursor: "pointer",
		listStyle: "none",
		borderRadius: radius.md,
		backgroundColor: { default: "transparent", ":hover": color.hover },
		transitionProperty: "background-color",
		transitionDuration: motion.fast,
		transitionTimingFunction: motion.ease,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	title: { flexGrow: 1, minWidth: 0, color: color.fg },
	meta: { color: color.faint, fontSize: font.xs, fontVariantNumeric: "tabular-nums" },
	failed: { color: color.danger },
	body: {
		display: "flex",
		flexDirection: "column",
		gap: space.sm,
		paddingInlineStart: 30,
		paddingInlineEnd: space.md,
		paddingTop: space.xs,
		paddingBottom: space.md,
	},
	label: { fontSize: font.xs, fontWeight: 500, color: color.muted },
	code: {
		margin: 0,
		padding: `${space.sm} ${space.md}`,
		maxHeight: 240,
		overflow: "auto",
		borderRadius: radius.md,
		backgroundColor: color.raised,
		boxShadow: `inset 0 0 0 1px ${color.line}`,
		fontFamily: font.mono,
		fontVariantLigatures: "none",
		fontSize: font.xs,
		whiteSpace: "pre-wrap",
		overflowWrap: "anywhere",
	},
	item: {
		display: "flex",
		alignItems: "center",
		gap: space.md,
		minHeight: 28,
		fontSize: font.sm,
		color: color.fg,
	},
	done: { color: color.muted, textDecorationLine: "line-through", textDecorationColor: color.faint },
})

const stepRings = {
	succeeded: { _tag: "Ring", color: color.success, progress: 1, mark: "check", label: "Done" },
	failed: { _tag: "Ring", color: color.danger, progress: 1, mark: "cross", label: "Failed" },
	waiting: { _tag: "Ring", color: color.warning, progress: 0, label: "Waiting on a person" },
	running: { _tag: "Ring", color: color.info, progress: 0.5, label: "Running" },
	queued: { _tag: "Ring", color: color.faint, progress: 0, label: "Queued" },
	stopped: { _tag: "Ring", color: color.faint, progress: 1, label: "Stopped" },
	skipped: { _tag: "Ring", color: color.faint, progress: 0, dashed: true, label: "Skipped" },
	refused: { _tag: "Ring", color: color.warning, progress: 1, mark: "cross", label: "Refused" },
} as const satisfies { readonly [S in RunStatus]: Parameters<typeof Ring>[1] }

const stepRing = (status: RunStatus) => stepRings[status]

export const Steps = <M>(
	h: Html.H<M>,
	options: {
		/** what the agent did, in order: each tool call, command or app action */
		readonly steps: ReadonlyArray<Step>
		/** the list's accessible name; "Steps" by default */
		readonly label?: string
	},
) =>
	h.ol
		.attrs({ "aria-label": options.label ?? "Steps", ...sx(styles.timeline) })
		.children(
			...options.steps.map((step, i) =>
				h.li
					.key(step.id)
					.attrs(sx(styles.step, i < options.steps.length - 1 && styles.connector))
					.children(
						h.details
							.attrs(sx(styles.card))
							.children(
								h.summary
									.attrs(sx(styles.summary))
									.children(
										Ring(h, stepRing(step.status)),
										h.span.attrs(sx(styles.title, step.status === "failed" && styles.failed)).children(step.title),
										step.duration !== undefined && h.span.attrs(sx(styles.meta)).children(step.duration),
									),
								(step.input !== undefined || step.result !== undefined) &&
									h.div
										.attrs(sx(styles.body))
										.children(
											step.input !== undefined && h.span.attrs(sx(styles.label)).children("Input"),
											step.input !== undefined && h.pre.attrs(sx(styles.code)).children(step.input),
											step.result !== undefined && h.span.attrs(sx(styles.label)).children("Result"),
											step.result !== undefined && h.pre.attrs(sx(styles.code)).children(step.result),
										),
							),
					),
			),
		)

export const Checklist = <M>(
	h: Html.H<M>,
	options: {
		/** the plan's items, in order, each not started, in progress or done */
		readonly items: ReadonlyArray<ChecklistItem>
		/** the list's accessible name; "Plan" by default */
		readonly label?: string
	},
) =>
	h.ul.attrs({ "aria-label": options.label ?? "Plan", "aria-live": "polite", ...sx(styles.list) }).children(
		...options.items.map((item) =>
			h.li
				.key(item.id)
				.attrs(sx(styles.item))
				.children(
					Ring(
						h,
						item.status === "done"
							? { _tag: "Ring", color: color.done, progress: 1, mark: "check", label: "Done" }
							: item.status === "in-progress"
								? { _tag: "Ring", color: color.caution, progress: 0.5, label: "In progress" }
								: { _tag: "Ring", color: color.faint, progress: 0, label: "Not started" },
					),
					h.span.attrs(sx(item.status === "done" && styles.done)).children(item.label),
				),
		),
	)
