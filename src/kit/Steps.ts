import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Ring } from "../Glyph.ts"
import { sx } from "../Sx.ts"
import { color, font, radius, space } from "../tokens.stylex.ts"

// K-STEPS and K-CHECKLIST: what an agent did and what it plans to do.
//
// Steps: each tool call, command or app action as a card (a native <details>, collapsed by default)
// with its input, result and duration. Checklist: a live plan the agent edits in place.

export interface Step {
	readonly id: string
	/** what ran, in words: "Searched Gmail", "Ran tests" */
	readonly title: string
	readonly status: "running" | "done" | "failed" | "waiting"
	/** the call's input and result, already formatted (often JSON) */
	readonly input?: string
	readonly result?: string
	/** already formatted: "1.2s" */
	readonly duration?: string
}

export interface ChecklistItem {
	readonly id: string
	readonly label: string
	readonly status: "not-started" | "in-progress" | "done"
}

const styles = stylex.create({
	list: { display: "flex", flexDirection: "column", gap: space.xs, margin: 0, padding: 0, listStyle: "none" },
	card: {
		borderRadius: radius.md,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.raised,
	},
	summary: {
		display: "flex",
		alignItems: "center",
		gap: space.md,
		paddingInline: space.md,
		paddingBlock: space.sm,
		fontSize: font.sm,
		cursor: "pointer",
		listStyle: "none",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		borderRadius: radius.md,
	},
	title: { flexGrow: 1, color: color.fg },
	meta: { color: color.faint, fontVariantNumeric: "tabular-nums" },
	failed: { color: color.danger },
	body: { display: "flex", flexDirection: "column", gap: space.sm, paddingInline: space.md, paddingBottom: space.md },
	label: {
		fontSize: font.xs,
		fontWeight: 600,
		color: color.faint,
		textTransform: "uppercase",
		letterSpacing: "0.04em",
	},
	code: {
		margin: 0,
		padding: space.sm,
		maxHeight: 240,
		overflow: "auto",
		borderRadius: radius.sm,
		backgroundColor: color.panel,
		fontFamily: font.mono,
		fontSize: font.xs,
		whiteSpace: "pre-wrap",
		overflowWrap: "anywhere",
	},
	item: {
		display: "flex",
		alignItems: "center",
		gap: space.md,
		paddingBlock: space.xxs,
		fontSize: font.base,
		color: color.fg,
	},
	done: { color: color.muted, textDecorationLine: "line-through", textDecorationColor: color.faint },
})

const stepRing = (status: Step["status"]) =>
	status === "done"
		? ({ _tag: "Ring", color: color.success, progress: 1, mark: "check", label: "Done" } as const)
		: status === "failed"
			? ({ _tag: "Ring", color: color.danger, progress: 1, mark: "cross", label: "Failed" } as const)
			: status === "waiting"
				? ({ _tag: "Ring", color: color.warning, progress: 0, label: "Waiting on a person" } as const)
				: ({ _tag: "Ring", color: color.info, progress: 0.5, label: "Running" } as const)

export const Steps = <M>(h: Html.H<M>, options: { readonly steps: ReadonlyArray<Step>; readonly label?: string }) =>
	h.ol
		.attrs({ "aria-label": options.label ?? "Steps", ...sx(styles.list) })
		.children(
			...options.steps.map((step) =>
				h.li
					.key(step.id)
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
	options: { readonly items: ReadonlyArray<ChecklistItem>; readonly label?: string },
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
