import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { buttonStyle } from "../Button.ts"
import type { Actor } from "../domain/Actor.ts"
import { sx } from "../Sx.ts"
import { color, font, motion, radius, space } from "../tokens.stylex.ts"
import { Prose } from "./Prose.ts"

// K-STREAM: a message an agent is still writing. Before the first word it shows a quiet shimmering
// "Thinking…", never an empty row. Then the text as it arrives, a Stop button while it runs, and a
// clear end: done, stopped (and by whom), or failed (and why). The agent's reasoning, when the app
// has it, folds into "Thought for 12s" with a disclosure. Screen readers hear the end state, not
// every token.
//
//   Stream(h, { status: "streaming", text: frames.join(""), onStop: Msg.ClickedStop() })
//   Stream(h, { status: "succeeded", text, reasoning: { text: thoughts, seconds: 12 } })
//   Thinking(h)                      the shimmering label on its own
//   Reasoning(h, { seconds: 12, text: thoughts })

// A reply is a run, so it ends in RunStatus's words (succeeded, stopped, failed); "streaming" is the one
// state of its own: running, with text arriving.
export type StreamStatus = "waiting" | "streaming" | "succeeded" | "stopped" | "failed"

// a highlight sweeps across the letters, left to right, every 1.5s
const sweep = stylex.keyframes({ from: { backgroundPosition: "100% 0" }, to: { backgroundPosition: "-100% 0" } })

const styles = stylex.create({
	message: { display: "flex", flexDirection: "column", gap: space.sm },
	caret: {
		display: "inline-block",
		width: 6,
		height: "1em",
		marginInlineStart: 2,
		verticalAlign: "text-bottom",
		borderRadius: 1,
		backgroundColor: color.fg,
		animationName: { default: stylex.keyframes({ "0%, 100%": { opacity: 1 }, "50%": { opacity: 0.2 } }), "@media (prefers-reduced-motion: reduce)": "none" },
		animationDuration: "1s",
		animationIterationCount: "infinite",
	},
	thinking: {
		display: "inline-block",
		minHeight: 24,
		lineHeight: "24px",
		fontSize: font.base,
		fontWeight: 500,
		color: { default: "transparent", "@media (prefers-reduced-motion: reduce)": color.muted },
		backgroundImage: `linear-gradient(90deg, ${color.faint} 0%, ${color.faint} 35%, ${color.fg} 50%, ${color.faint} 65%, ${color.faint} 100%)`,
		backgroundSize: "200% 100%",
		backgroundClip: "text",
		WebkitBackgroundClip: "text",
		animationName: { default: sweep, "@media (prefers-reduced-motion: reduce)": "none" },
		animationDuration: "1.5s",
		animationTimingFunction: "linear",
		animationIterationCount: "infinite",
	},
	reasoning: { display: "flex", flexDirection: "column", gap: space.xs, minWidth: 0 },
	summary: {
		display: "inline-flex",
		alignItems: "center",
		gap: space.xs,
		width: "fit-content",
		minHeight: 24,
		marginInlineStart: `calc(-1 * ${space.xs})`,
		paddingInline: space.xs,
		borderRadius: radius.sm,
		color: { default: color.muted, ":hover": color.fg },
		fontSize: font.sm,
		fontWeight: 500,
		cursor: "pointer",
		listStyle: "none",
		userSelect: "none",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		transitionProperty: "color",
		transitionDuration: motion.fast,
		"::-webkit-details-marker": { display: "none" },
	},
	chevron: {
		width: 12,
		height: 12,
		flexShrink: 0,
		transitionProperty: "transform",
		transitionDuration: motion.base,
		transitionTimingFunction: motion.ease,
		transform: { default: "rotate(0deg)", [stylex.when.ancestor("[open]")]: "rotate(90deg)" },
	},
	thoughts: {
		margin: 0,
		paddingInlineStart: space.lg,
		borderInlineStartWidth: 2,
		borderInlineStartStyle: "solid",
		borderInlineStartColor: color.line,
		color: color.muted,
		fontSize: font.sm,
		lineHeight: 1.6,
		whiteSpace: "pre-wrap",
	},
	footer: { display: "flex", alignItems: "center", gap: space.md, minHeight: 28, fontSize: font.sm, color: color.faint },
	failed: { color: color.danger },
})

/** "Thinking…" with a light sweeping across it: an agent is working and has nothing to show yet. */
export const Thinking = <M>(h: Html.H<M>, label = "Thinking…") =>
	h.span.attrs({ role: "status", ...sx(styles.thinking) }).children(label)

/** How long an agent thought, for the disclosure's label: "Thought for 12s", "Thought for 1m 5s". */
export const thoughtFor = (seconds: number) => {
	const s = Math.max(1, Math.round(seconds))
	return s < 60 ? `Thought for ${s}s` : `Thought for ${Math.floor(s / 60)}m${s % 60 === 0 ? "" : ` ${s % 60}s`}`
}

export interface ReasoningOptions {
	/** still thinking: the shimmering label instead of the disclosure */
	readonly thinking?: boolean | undefined
	/** how long it thought, once done */
	readonly seconds?: number | undefined
	/** the reasoning itself, shown when the disclosure opens; untrusted model text */
	readonly text?: string | undefined
}

/** An agent's reasoning: "Thinking…" while it thinks, then "Thought for Ns", collapsed, to open. */
export const Reasoning = <M>(h: Html.H<M>, options: ReasoningOptions) => {
	if (options.thinking === true) return h.div.attrs(sx(styles.reasoning)).children(Thinking(h))
	const label = options.seconds === undefined ? "Thought" : thoughtFor(options.seconds)
	const text = options.text?.trim() ?? ""
	return text === ""
		? h.div.attrs(sx(styles.reasoning)).children(h.span.attrs(sx(styles.summary)).children(label))
		: h.details.attrs(sx(styles.reasoning)).children(
			h.summary.attrs(sx(styles.summary)).children(
				label,
				h.svg.attrs({ viewBox: "0 0 12 12", fill: "none", "aria-hidden": "true", ...sx(styles.chevron) })
					.children(h.path.attrs({ d: "M4.5 2.5 8 6l-3.5 3.5", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round", "stroke-linejoin": "round" })),
			),
			h.p.attrs(sx(styles.thoughts)).children(text),
		)
}

export interface StreamOptions<M> {
	/** waiting for the first words, streaming, or ended: succeeded, stopped or failed */
	readonly status: StreamStatus
	/** everything received so far */
	readonly text: string
	/** shown while nothing has arrived yet; "Thinking…" when left out */
	readonly waitingLabel?: string
	/** the agent's reasoning: shown as "Thought for Ns" above the reply once text arrives */
	readonly reasoning?: { readonly text?: string | undefined; readonly seconds?: number | undefined } | undefined
	/** for "stopped": who stopped it */
	readonly stoppedBy?: Actor
	/** for "failed": why, in a sentence */
	readonly failure?: string
	/** send to stop it; omit when this person can't stop it */
	readonly onStop?: M
}

export const Stream = <M>(h: Html.H<M>, options: StreamOptions<M>) => {
	const running = options.status === "waiting" || options.status === "streaming"
	const empty = options.text === ""
	const end =
		options.status === "stopped"
			? `Stopped${options.stoppedBy === undefined ? "" : ` by ${options.stoppedBy.name}`}`
			: options.status === "failed"
				? `Failed${options.failure === undefined ? "" : `: ${options.failure}`}`
				: null
	return h.div.attrs({ "aria-busy": running ? "true" : "false", ...sx(styles.message) }).children(
		empty && running
			? Thinking(h, options.waitingLabel ?? "Thinking…")
			: [
				options.reasoning !== undefined && Reasoning(h, options.reasoning),
				!empty && Prose(h, options.text),
			],
		h.div.attrs({ role: "status", ...sx(styles.footer) }).children(
			options.status === "streaming" &&
				!empty &&
				h.span.children("Writing", h.span.attrs({ "aria-hidden": "true", ...sx(styles.caret) })),
			end !== null && h.span.attrs(sx(options.status === "failed" && styles.failed)).children(end),
			running &&
				options.onStop !== undefined &&
				h.button
					.attrs({ type: "button", ...sx(...buttonStyle({ size: "sm", emphasis: "outline" })) })
					.on("click", options.onStop)
					.children("Stop"),
		),
	)
}
