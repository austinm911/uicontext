import { Component, Mount, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema, Stream } from "effect"
import { Button } from "../../Button.ts"
import { sx } from "../../Sx.ts"
import { color, font, motion, radius, shadow, space } from "../../tokens.stylex.ts"
import { Icon } from "./Icons.ts"

// A product tour: one hint at a time, pointing at a real control on the page by its id. The hint
// sits beside its target (CSS anchor positioning, flipping above when there's no room below) and
// rings the target so the eye finds it; on a phone it docks to the bottom of the screen instead. The
// hint doesn't trap focus or dim the page: the person can use the control it points at. Next takes
// focus when a hint opens, Escape ends the tour, and the app decides when a tour runs.

export const TourStep = Schema.Struct({
	/** the id of the element the hint points at */
	target: Schema.String,
	title: Schema.String,
	body: Schema.String,
})
export type TourStep = typeof TourStep.Type

export const TourHintProps = Schema.Struct({
	steps: Schema.Array(TourStep),
	/** the step showing, or null when no tour runs */
	step: Schema.NullOr(Schema.Number),
})
export type TourHintProps = typeof TourHintProps.Type

export const TourHintMessage = UiSchema.TaggedEnum({ ClickedNext: {}, ClickedBack: {}, ClickedEnd: {}, PressedKey: { key: Schema.String } })

export const TourHintEvents = UiSchema.TaggedEnum({
	RequestedStep: { step: Schema.Number },
	/** the tour ended: `finished` when the last step's Done was pressed, otherwise skipped */
	RequestedEnd: { finished: Schema.Boolean },
})

/**
 * Ties the hint to its target: the target's anchor name and a ring through the CSSOM (a strict CSP
 * allows it), scrolls the target into view, and gives the hint's main button focus.
 */
export const PointAtTarget = Mount.makeStream("TourHint.PointAtTarget", { args: { target: Schema.String } }, (node: HTMLElement, args) =>
	Stream.callback<never>(() =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const target = document.getElementById(args.target)
				if (target === null) return () => {}
				const name = `--tour-${args.target.replaceAll(/[^a-zA-Z0-9_-]/gu, "-")}`
				target.style.setProperty("anchor-name", name)
				target.style.setProperty("outline", "2px solid light-dark(#18181b, #fafafa)")
				target.style.setProperty("outline-offset", "3px")
				node.style.setProperty("position-anchor", name)
				target.scrollIntoView({ block: "nearest", inline: "nearest" })
				if (!CSS.supports("anchor-name: --a")) {
					const rect = target.getBoundingClientRect()
					node.style.setProperty("top", `${rect.bottom + 12}px`)
					node.style.setProperty("left", `${Math.max(12, rect.left)}px`)
				}
				node.querySelector<HTMLElement>("[data-tour-primary]")?.focus({ preventScroll: true })
				return () => {
					target.style.removeProperty("anchor-name")
					target.style.removeProperty("outline")
					target.style.removeProperty("outline-offset")
				}
			}),
			(cleanup) => Effect.sync(cleanup),
		),
	),
)

const styles = stylex.create({
	hint: {
		boxSizing: "border-box",
		position: "fixed",
		inset: "auto",
		top: { default: "anchor(bottom)", "@media (max-width: 520px)": "auto" },
		justifySelf: { default: "anchor-center", "@media (max-width: 520px)": "stretch" },
		bottom: { default: "auto", "@media (max-width: 520px)": space.lg },
		left: { default: "auto", "@media (max-width: 520px)": space.lg },
		right: { default: "auto", "@media (max-width: 520px)": space.lg },
		positionTryFallbacks: "flip-block",
		margin: 0,
		marginTop: { default: space.lg, "@media (max-width: 520px)": 0 },
		width: { default: 320, "@media (max-width: 520px)": "auto" },
		maxWidth: "calc(100vw - 24px)",
		padding: space.xl,
		display: "grid",
		gap: space.md,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: radius.lg,
		backgroundColor: color.overlay,
		color: color.fg,
		boxShadow: shadow.lg,
		fontFamily: font.sans,
		// enters from its target's side; leaves faster
		opacity: { default: 0, ":popover-open": { default: 1, "@starting-style": 0 } },
		transform: { default: "translateY(-4px) scale(0.98)", ":popover-open": { default: "none", "@starting-style": "translateY(-4px) scale(0.98)" } },
		transitionProperty: "opacity, transform, display, overlay",
		transitionDuration: { default: motion.exit, ":popover-open": motion.enter },
		transitionTimingFunction: motion.easeOut,
		transitionBehavior: "allow-discrete",
	},
	top: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.md },
	count: { fontSize: font.xs, fontWeight: 500, color: color.muted, fontVariantNumeric: "tabular-nums", letterSpacing: "0.02em" },
	dots: { display: "flex", gap: space.xs },
	dot: { width: 6, height: 6, borderRadius: radius.full, backgroundColor: color.lineStrong },
	dotOn: { backgroundColor: color.fg },
	title: { margin: 0, fontSize: font.base, fontWeight: 600, letterSpacing: "-0.01em" },
	body: { margin: 0, fontSize: font.sm, lineHeight: 1.55, color: color.muted },
	foot: { display: "flex", alignItems: "center", gap: space.sm, marginTop: space.xs },
	skip: { marginInlineEnd: "auto" },
	close: { marginInlineEnd: -6, marginTop: -6 },
})

export const TourHint = Html.component({
	name: "TourHint",
	props: TourHintProps,
	model: Schema.Null,
	message: TourHintMessage,
	events: TourHintEvents,
}).make({
	init: () => null,
	update: {
		ClickedNext: ($) => {
			const step = $.props.step
			if (step === null) return $.model
			return step >= $.props.steps.length - 1
				? $.emit(TourHintEvents.RequestedEnd({ finished: true }))
				: $.emit(TourHintEvents.RequestedStep({ step: step + 1 }))
		},
		ClickedBack: ($) => ($.props.step === null || $.props.step === 0 ? $.model : $.emit(TourHintEvents.RequestedStep({ step: $.props.step - 1 }))),
		ClickedEnd: ($) => $.emit(TourHintEvents.RequestedEnd({ finished: false })),
		PressedKey: ($, { key }) => (key === "Escape" ? $.emit(TourHintEvents.RequestedEnd({ finished: false })) : $.model),
	},
	view: (h) => {
		const { steps, step } = h.props
		const current = step === null ? undefined : steps[step]
		if (current === undefined || step === null) return h.div.attr("hidden", "")
		const last = step === steps.length - 1
		const titleId = `tour-title-${step}`
		return h.div
			.key(`${step}:${current.target}`)
			.attrs({ role: "dialog", "aria-modal": "false", "aria-labelledby": titleId, "aria-describedby": `tour-body-${step}`, ...sx(styles.hint) })
			.popover("manual", true)
			.on("keydown", ({ key }) => TourHintMessage.PressedKey({ key }))
			.onMount(PointAtTarget({ target: current.target }).pipe(Mount.map(() => Component.noop)))
			.children(
				h.div.attrs(sx(styles.top)).children(
					h.span.attrs(sx(styles.count)).children(`${step + 1} of ${steps.length}`),
					Button(h, { emphasis: "ghost", size: "sm", iconOnly: true, style: styles.close })
						.attr("aria-label", "End tour")
						.on("click", TourHintMessage.ClickedEnd())
						.children(Icon(h, "x", 14)),
				),
				h.h2.attrs({ id: titleId, ...sx(styles.title) }).children(current.title),
				h.p.attrs({ id: `tour-body-${step}`, ...sx(styles.body) }).children(current.body),
				h.div.attrs(sx(styles.foot)).children(
					h.span.attrs({ "aria-hidden": "true", ...sx(styles.dots, styles.skip) }).children(steps.map((_, i) => h.span.key(String(i)).attrs(sx(styles.dot, i === step && styles.dotOn)))),
					step > 0 && Button(h, { emphasis: "ghost", size: "sm" }).on("click", TourHintMessage.ClickedBack()).children("Back"),
					Button(h, { tone: "primary", size: "sm" }).attr("data-tour-primary", "").on("click", TourHintMessage.ClickedNext()).children(last ? "Done" : "Next"),
				),
			)
	},
})
