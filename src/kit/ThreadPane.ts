import { Mount, UiSchema } from "@effect/ui"
import { Html, HtmlSubscription } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Queue, Schema, Stream } from "effect"
import { buttonStyle } from "../Button.ts"
import { Sheet } from "../Sheet.ts"
import { sx } from "../Sx.ts"
import { color, font, motion, space } from "../tokens.stylex.ts"

// K-THREAD-PANE: a reply thread opened beside a channel. Where there's room it's a panel at the
// channel's side: focus moves to its heading when it opens and goes back to what opened it when it
// closes, and Escape or the close button asks to close. Where the space it sits in is narrower than
// `breakpoint` (a phone), it opens as a bottom Sheet instead, a modal that keeps focus inside.
//
// It measures the element it's placed in, so put it in the same row as the channel:
//
//   h.div.attrs(sx(layout.row)).children(
//     Channel(h, { ... onEmit: { RequestedOpenThread: ({ message }) => Msg.OpenedThread({ message }) } }),
//     ThreadPane(h, { props: { open: model.thread !== null, title: "Thread", subtitle: "#triage" },
//       onEmit: { RequestedClose: () => Msg.ClosedThread() },
//       slots: { content: Channel(h, { key: "thread", props: { thread: true, ... } }), composer: Composer(h, { ... }) } }),
//   )

const ThreadPaneMessage = UiSchema.TaggedEnum({
	Resized: { compact: Schema.Boolean },
	ClickedClose: {},
	PressedEscape: {},
})

export const ThreadPaneEvents = UiSchema.TaggedEnum({
	/** the person closed the pane: its close button, Escape, or the sheet's backdrop */
	RequestedClose: {},
})

/** Reports whether the element the pane sits in is narrower than the breakpoint, as it changes. */
const WatchWidth = Mount.makeStream("ThreadPane.WatchWidth", { args: { breakpoint: Schema.Number } },
	(node: HTMLElement, initial) => Stream.callback<typeof ThreadPaneMessage.Type>(Effect.fnUntraced(function* (queue) {
		const host = node.parentElement ?? node
		let compact: boolean | null = null
		const sync = () => {
			const width = host.getBoundingClientRect().width
			if (width === 0) return
			const next = width < initial.breakpoint
			if (next === compact) return
			compact = next
			Queue.offerUnsafe(queue, ThreadPaneMessage.Resized({ compact: next }))
		}
		yield* Effect.acquireRelease(
			Effect.sync(() => {
				const observer = new ResizeObserver(sync)
				observer.observe(host)
				sync()
				return observer
			}),
			(observer) => Effect.sync(() => observer.disconnect()),
		)
	})),
)

/** Moves focus into the pane when it opens, and back to what opened it when it closes. */
const HoldFocus = Mount.makeStream("ThreadPane.HoldFocus", {}, (node: HTMLElement) =>
	Stream.callback<never>(() =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const before = document.activeElement instanceof HTMLElement && document.activeElement !== document.body
					? document.activeElement
					: null
				// a pane that's open as the page loads leaves focus alone; one a person opened takes it
				if (before !== null) node.querySelector<HTMLElement>("[data-pane-heading]")?.focus({ preventScroll: true })
				return before
			}),
			(before) => Effect.sync(() => {
				const active = document.activeElement
				const lost = active === null || active === document.body || !active.isConnected || node.contains(active)
				if (lost && before !== null && before.isConnected) before.focus({ preventScroll: true })
			}),
		),
	),
)

const styles = stylex.create({
	host: { display: "contents" },
	pane: {
		boxSizing: "border-box",
		display: "flex",
		flexDirection: "column",
		// a share of the row it sits in, not of the window, so it fits a split view as well as a page
		width: "clamp(280px, 42%, 440px)",
		flexShrink: 0,
		minWidth: 0,
		height: "100%",
		minHeight: 0,
		borderInlineStartWidth: 1,
		borderInlineStartStyle: "solid",
		borderInlineStartColor: color.line,
		backgroundColor: color.panel,
		// slides in from the edge it docks to; with reduced motion it fades
		animationName: stylex.keyframes({ from: { opacity: 0, transform: `translateX(calc(${motion.shift} * 2))` } }),
		animationDuration: motion.enter,
		animationTimingFunction: motion.easeOut,
	},
	header: {
		display: "flex",
		alignItems: "center",
		gap: space.md,
		minHeight: 52,
		paddingInline: space.xl,
		borderBottomWidth: 1,
		borderBottomStyle: "solid",
		borderBottomColor: color.line,
	},
	headings: { display: "flex", alignItems: "baseline", gap: space.sm, flexGrow: 1, minWidth: 0 },
	title: { margin: 0, fontSize: font.base, fontWeight: 600, color: color.fg, letterSpacing: "-0.01em", outline: "none" },
	subtitle: { fontSize: font.sm, color: color.faint, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	content: { display: "grid", gridTemplateRows: "minmax(0, 1fr)", flexGrow: 1, minHeight: 0 },
	composer: { padding: space.lg, paddingBlockStart: space.sm },
	sheetBody: { display: "flex", flexDirection: "column", gap: space.md, minHeight: "50dvh" },
	x: { width: 14, height: 14 },
})

const CloseIcon = <M>(h: Html.H<M>) =>
	h.svg.attrs({ viewBox: "0 0 14 14", "aria-hidden": "true", ...sx(styles.x) })
		.children(h.path.attrs({ d: "M3.5 3.5l7 7M10.5 3.5l-7 7", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round", fill: "none" }))

export const ThreadPane = Html.component({
	name: "ThreadPane",
	props: Schema.Struct({
		/** whether the pane shows */
		open: Schema.Boolean,
		/** the pane's heading: "Thread" */
		title: Schema.String,
		/** where the thread is: "#triage" */
		subtitle: Schema.optional(Schema.String),
		/** below this width (in CSS pixels) of the space it sits in, the pane is a bottom Sheet; 720 by default */
		breakpoint: Schema.optional(Schema.Number),
	}),
	model: Schema.Struct({ compact: Schema.Boolean }),
	message: ThreadPaneMessage,
	events: ThreadPaneEvents,
	slots: ["content", "composer"],
	restore: false,
}).make({
	init: () => ({ compact: false }),
	// Escape closes the side pane wherever focus is: a deep-linked thread opens without taking focus,
	// so a listener on the pane alone would never hear it. Escape something else already used (a
	// menu, a popup, a composer stopping an agent) or a modal dialog's Escape is left alone. As a
	// sheet, the Sheet handles its own Escape.
	subscriptions: ($) =>
		$.props.open && !$.model.compact
			? [
					HtmlSubscription.onDocument("keydown", ({ key, defaultPrevented, modal, composing }) =>
						key === "Escape" && !defaultPrevented && !modal && !composing ? ThreadPaneMessage.PressedEscape() : undefined,
					),
				]
			: [],
	update: {
		Resized: ($, { compact }) => $.evolve({ compact }),
		ClickedClose: ($) => $.props.open ? $.emit(ThreadPaneEvents.RequestedClose()) : $.model,
		PressedEscape: ($) => $.props.open ? $.emit(ThreadPaneEvents.RequestedClose()) : $.model,
	},
	view: (h, model) => {
		const { open, title, subtitle } = h.props
		return h.div
			.attrs({ "data-thread-pane": "", ...sx(styles.host) })
			.onMount(WatchWidth({ breakpoint: h.props.breakpoint ?? 720 }))
			.children(
				open && model.compact &&
					Sheet(h, {
						key: "sheet",
						open: true,
						side: "bottom",
						title,
						...(subtitle === undefined ? {} : { description: subtitle }),
						onRequestedClose: ThreadPaneMessage.ClickedClose(),
						children: [h.div.attrs(sx(styles.sheetBody)).children(h.div.attrs(sx(styles.content)).children(h.slots.content), h.slots.composer)],
					}),
				open && !model.compact &&
					h.aside.key("pane")
						.attrs({ "aria-labelledby": h.id("title"), ...sx(styles.pane) })
						.onMount(HoldFocus({}))
						.children(
							h.header.attrs(sx(styles.header)).children(
								h.div.attrs(sx(styles.headings)).children(
									h.h2.attrs({ id: h.id("title"), tabindex: "-1", "data-pane-heading": "", ...sx(styles.title) }).children(title),
									subtitle !== undefined && h.span.attrs(sx(styles.subtitle)).children(subtitle),
								),
								h.button
									.attrs({ type: "button", "aria-label": "Close thread", title: "Close", ...sx(...buttonStyle({ size: "sm", emphasis: "ghost", iconOnly: true })) })
									.on("click", ThreadPaneMessage.ClickedClose())
									.children(CloseIcon(h)),
							),
							h.div.attrs(sx(styles.content)).children(h.slots.content),
							h.div.attrs(sx(styles.composer)).children(h.slots.composer),
						),
			)
	},
})
