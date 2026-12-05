import { Component, Mount, type View } from "effect/ui"
import type { Html } from "effect/ui/html"
import { AlertDialog as AlertDialogRoot, type AlertDialogParts, Dialog as DialogRoot } from "effect/ui/kit"
import { Effect, Stream } from "effect"
import * as stylex from "@stylexjs/stylex"
import { type Style, sx } from "./Sx.ts"
import { color, corner, elevation, font, motion, space, stroke } from "./tokens.stylex.ts"
import { safeArea } from "./safeArea.stylex.ts"

// Dialog: a modal window over the page, in the top layer. Focus moves in, stays inside and goes back
// to where it was; the page behind is dimmed, takes no presses and is hidden from screen readers; and
// Escape or a press on the dimmed page asks to close. Popups drawn above it, such as menus opened
// from inside it and toasts, stay usable while it's open. The Model owns `open`: a close request
// arrives as `onClose`, and the Model decides whether to close.
//
//   Dialog(h, { open: model.confirming, label: "Delete issue", onClose: Msg.ClosedConfirm(), children: [...] })

const styles = stylex.create({
	anchor: { display: "contents" },
	backdrop: {
		position: "fixed",
		// an app's frame names itself --app-frame (frame.root in the templates): an overlay covers that
		// box, so an app shown inside a page keeps its overlays inside it, and never past the screen's
		// edges when the frame runs past them. With no frame, the whole screen.
		insetBlockStart: { default: 0, "@supports (top: anchor(top))": "max(0px, anchor(--app-frame top, 0px))" },
		insetBlockEnd: { default: 0, "@supports (top: anchor(top))": "max(0px, anchor(--app-frame bottom, 0px))" },
		insetInlineStart: { default: 0, "@supports (top: anchor(top))": "max(0px, anchor(--app-frame start, 0px))" },
		insetInlineEnd: { default: 0, "@supports (top: anchor(top))": "max(0px, anchor(--app-frame end, 0px))" },
		backgroundColor: "rgb(0 0 0 / 0.4)",
		opacity: { default: 1, ":is([data-starting-style], [data-ending-style])": 0 },
		transitionProperty: "opacity",
		transitionDuration: { default: motion.enter, ":is([data-ending-style])": motion.exit },
		transitionTimingFunction: motion.easeOut,
	},
	// centers the window; presses beside it fall through to the backdrop. On a phone the window sits
	// at the bottom, full width, where a thumb reaches its actions.
	viewport: {
		position: "fixed",
		insetBlockStart: { default: 0, "@supports (top: anchor(top))": "max(0px, anchor(--app-frame top, 0px))" },
		insetBlockEnd: { default: 0, "@supports (top: anchor(top))": "max(0px, anchor(--app-frame bottom, 0px))" },
		insetInlineStart: { default: 0, "@supports (top: anchor(top))": "max(0px, anchor(--app-frame start, 0px))" },
		insetInlineEnd: { default: 0, "@supports (top: anchor(top))": "max(0px, anchor(--app-frame end, 0px))" },
		display: "grid",
		// one definite cell, so the window's height can be a share of the frame's
		gridTemplateRows: "minmax(0, 1fr)",
		gridTemplateColumns: "minmax(0, 1fr)",
		placeItems: { default: "center", "@media (max-width: 640px)": "end stretch" },
		padding: { default: space.lg, "@media (max-width: 640px)": 0 },
		pointerEvents: "none",
	},
	dialog: {
		boxSizing: "border-box",
		maxBlockSize: "min(85%, 720px)",
		overflow: "auto",
		overscrollBehavior: "contain",
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: { default: corner.modal, "@media (max-width: 640px)": `calc(${corner.modal} + 4px) calc(${corner.modal} + 4px) 0 0` },
		paddingBlockEnd: { default: 0, "@media (max-width: 640px)": safeArea.bottom },
		backgroundColor: color.overlay,
		color: color.fg,
		boxShadow: elevation.modal,
		fontSize: font.base,
		pointerEvents: "auto",
		outline: "none",
		// enter and exit: the window stays shown until these finish. It grows in place, centered, and
		// leaves faster than it came; on a phone it rises from the edge like a sheet.
		opacity: { default: 1, ":is([data-starting-style], [data-ending-style])": 0 },
		transform: {
			default: "none",
			":is([data-starting-style], [data-ending-style])": {
				default: `scale(${motion.pop})`,
				"@media (max-width: 640px)": `translateY(calc(${motion.shift} * 6))`,
			},
		},
		transitionProperty: "opacity, transform",
		transitionDuration: { default: motion.enter, ":is([data-ending-style])": motion.exit },
		transitionTimingFunction: { default: motion.easeOut, "@media (max-width: 640px)": motion.easeDrawer },
	},
	sm: { width: { default: "min(100%, 400px)", "@media (max-width: 640px)": "100%" } },
	md: { width: { default: "min(100%, 560px)", "@media (max-width: 640px)": "100%" } },
	lg: { width: { default: "min(100%, 800px)", "@media (max-width: 640px)": "100%" } },
	header: { display: "flex", flexDirection: "column", gap: space.sm, paddingInline: space.xxl, paddingTop: space.xxl },
	title: { margin: 0, fontSize: font.lg, lineHeight: 1.3, fontWeight: 600, letterSpacing: "-0.01em", color: color.fg },
	description: { margin: 0, fontSize: font.sm, lineHeight: 1.5, color: color.muted },
	body: { paddingInline: space.xxl, paddingBlock: space.xl },
	instant: { transitionProperty: "none" },
	footer: {
		display: "flex",
		flexWrap: "wrap",
		justifyContent: "flex-end",
		gap: space.md,
		paddingInline: space.xxl,
		paddingTop: space.xs,
		paddingBottom: space.xxl,
	},
})

export interface DialogOptions<M, C extends View.Children<M>> {
	/**
	 * names the dialog among others in the same view; `label` (or `labelledBy`) by default, so give a
	 * key when the label changes while the dialog is open
	 */
	readonly key?: string
	/** Whether the dialog shows. The caller keeps it. */
	readonly open: boolean
	/** sent for Escape and presses on the dimmed page; the Model closes the dialog, or keeps it open */
	readonly onClose: M
	/** the dialog's accessible name, when it has no DialogTitle */
	readonly label?: string
	/** the ids of the elements that name and describe it, in place of `label` */
	readonly labelledBy?: string
	/** The id of the element that describes it, such as DialogHeader's description. */
	readonly describedBy?: string
	/** an alertdialog: it interrupts to ask for an answer (a confirmation), rather than holding a task */
	readonly alert?: boolean
	/** The dialog's width; `md` by default. */
	readonly size?: "sm" | "md" | "lg"
	/** What the dialog holds: usually DialogHeader, the body and DialogFooter. */
	readonly children: C
	/** StyleX styles applied after the dialog's own. */
	readonly style?: Style
	/**
	 * Opens and closes at once, without fading or growing: for a dialog people open many times a day
	 * from the keyboard, such as a command menu.
	 */
	readonly instant?: boolean
}

/**
 * Escape pressed in a popup opened inside the dialog (a menu, a combobox, a popover) belongs to that
 * popup: it closes it, and the dialog stays open. The dialog asks to close only on an Escape nothing
 * took, so this marks one aimed at a nested popup as taken before the dialog hears it.
 */
const KeepLayerEscape = Mount.makeStream("Dialog.KeepLayerEscape", {}, (node: HTMLElement) =>
	Stream.callback<never>(() =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const keydown = (event: KeyboardEvent) => {
					if (event.key !== "Escape" || event.isComposing) return
					const target = event.target
					if (!(target instanceof Element) || !node.contains(target)) return
					const dialog = node.querySelector("[data-dialog-portal]")
					const layer = target.closest("[popover]")
					if (dialog !== null && layer !== null && layer !== dialog && dialog.contains(layer) && layer.matches(":popover-open")) {
						event.preventDefault()
					}
				}
				node.ownerDocument.addEventListener("keydown", keydown, { capture: true })
				return () => node.ownerDocument.removeEventListener("keydown", keydown, { capture: true })
			}),
			(cleanup) => Effect.sync(cleanup),
		),
	),
)

export const Dialog = <M, C extends View.Children<M>>(h: Html.H<M>, options: DialogOptions<M, C>) => {
	const key = options.key ?? options.label ?? options.labelledBy
	// the dialog sits in the top layer; in the page it leaves only a box-less wrapper
	const view = (dialog: AlertDialogParts) =>
		h.div.attrs(sx(styles.anchor)).onMount(KeepLayerEscape({}).pipe(Mount.map(() => Component.noop))).children(
			dialog.portal(h.div)?.children(
				dialog.backdrop(h.div)?.attrs(sx(styles.backdrop, options.instant === true && styles.instant)),
				dialog
					.viewport(h.div)
					.attrs(sx(styles.viewport))
					.children(
						dialog
							.popup(h.div)
							// on a phone it's a bottom sheet: toasts rise above it
							.attrs({
								"aria-label": options.label,
								"aria-labelledby": options.labelledBy,
								"aria-describedby": options.describedBy,
								"data-toast-avoid": "",
								...sx(styles.dialog, styles[options.size ?? "md"], options.instant === true && styles.instant, options.style),
							})
							.children(options.children),
					),
			),
		)
	const onEmit = {
		RequestedOpen: () => undefined,
		RequestedClose: () => options.onClose,
		Settled: () => undefined,
	}
	// kept in the page while closed, hidden, as a closed <dialog> is. An alertdialog waits for an
	// answer: a press on the page doesn't dismiss it, Escape still does
	const props = { open: options.open, keepMounted: true }
	return options.alert === true
		? AlertDialogRoot(h, { ...(key === undefined ? {} : { key }), props, onEmit, view })
		: DialogRoot(h, { ...(key === undefined ? {} : { key }), props, onEmit, view })
}

/** The dialog's title and an optional description, at the top. */
export const DialogHeader = <M>(
	h: Pick<Html.H<M>, "header" | "h2" | "p">,
	options: {
		/** The dialog's title, which names it. */
		readonly title: string
		/** The title's id, for the dialog's `labelledBy`. */
		readonly titleId?: string
		/** A sentence under the title on what the dialog is for. */
		readonly description?: string
		/** The description's id, for the dialog's `describedBy`. */
		readonly descriptionId?: string
	},
) =>
	h.header
		.attrs(sx(styles.header))
		.children(
			h.h2.attrs({ id: options.titleId, ...sx(styles.title) }).children(options.title),
			options.description !== undefined &&
				h.p.attrs({ id: options.descriptionId, ...sx(styles.description) }).children(options.description),
		)

export const DialogBody = <M, C extends View.Children<M>>(h: Html.H<M>, children: C) =>
	h.div.attrs(sx(styles.body)).children(children)

/** The dialog's actions, right-aligned: secondary first, the primary action last. */
export const DialogFooter = <M, C extends View.Children<M>>(h: Html.H<M>, children: C) =>
	h.footer.attrs(sx(styles.footer)).children(children)
