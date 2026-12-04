import { Mount, type View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Queue, Stream } from "effect"
import { sx } from "../../../Sx.ts"
import { color } from "../../../tokens.stylex.ts"

// Two panes side by side with a handle between them: drag it, or focus it and use the arrow keys
// (Home and End for the limits). The page owns the start pane's width. Below 900px the panes stack
// and only one shows at a time: the page picks which with its own tabs.

export const SPLIT = { min: 320, max: 760, step: 24, initial: 440 } as const

export const clampSplit = (width: number) => Math.round(Math.min(SPLIT.max, Math.max(SPLIT.min, width)))

/** The width a key asks for, or null for a key the handle ignores. Give it the key in reading order, through `inlineKey`. */
export const splitForKey = (width: number, key: string) =>
	key === "ArrowLeft" ? clampSplit(width - SPLIT.step)
		: key === "ArrowRight" ? clampSplit(width + SPLIT.step)
			: key === "Home" ? SPLIT.min
				: key === "End" ? SPLIT.max
					: null

/** Dragging the handle: the start pane's width, measured from the split's start edge. */
export const DragSplit = Mount.makeStream("AgentStudio/DragSplit", {}, (node: HTMLElement) =>
	Stream.callback<{ readonly width: number; readonly done: boolean }>((queue) =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const widthAt = (x: number) => {
					const box = node.parentElement?.getBoundingClientRect()
					if (box === undefined) return SPLIT.initial
					return getComputedStyle(node).direction === "rtl" ? box.right - x : x - box.left
				}
				const move = (event: PointerEvent) => Queue.offerUnsafe(queue, { width: widthAt(event.clientX), done: false })
				const up = (event: PointerEvent) => {
					node.removeEventListener("pointermove", move)
					node.removeEventListener("pointerup", up)
					Queue.offerUnsafe(queue, { width: widthAt(event.clientX), done: true })
				}
				const down = (event: PointerEvent) => {
					if (event.button !== 0) return
					event.preventDefault()
					node.setPointerCapture(event.pointerId)
					node.addEventListener("pointermove", move)
					node.addEventListener("pointerup", up)
				}
				node.addEventListener("pointerdown", down)
				return () => {
					node.removeEventListener("pointerdown", down)
					node.removeEventListener("pointermove", move)
					node.removeEventListener("pointerup", up)
				}
			}),
			(cleanup) => Effect.sync(cleanup),
		),
	),
)

const stacked = "@container (max-width: 899px)"
const styles = stylex.create({
	split: {
		display: "grid", flexGrow: 1, minHeight: 0, minWidth: 0,
		gridTemplateColumns: { default: "var(--split, 440px) 1px minmax(0, 1fr)", [stacked]: "minmax(0, 1fr)" },
		gridTemplateRows: "minmax(0, 1fr)",
	},
	pane: { display: "flex", flexDirection: "column", minWidth: 0, minHeight: 0 },
	hiddenStacked: { display: { default: "flex", [stacked]: "none" } },
	handle: {
		position: "relative", display: { default: "block", [stacked]: "none" }, width: 1, backgroundColor: color.line, cursor: "col-resize", touchAction: "none",
		outline: "none",
		"::after": { content: '""', position: "absolute", insetBlock: 0, insetInline: -5, zIndex: 1 },
		backgroundImage: { default: "none", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": `linear-gradient(${color.lineStrong}, ${color.lineStrong})` }, ":focus-visible": `linear-gradient(${color.focusRing}, ${color.focusRing})` },
		boxShadow: { default: "none", ":focus-visible": `0 0 0 2px ${color.focusRing}` },
	},
	end: { backgroundColor: color.app },
})

export interface SplitPaneOptions<M, S, E> {
	readonly label: string
	readonly width: number
	/** which pane shows when the panes stack */
	readonly shown: "start" | "end"
	readonly start: S
	readonly end: E
	readonly pressedKey: (key: string) => M
	readonly dragged: (drag: { readonly width: number; readonly done: boolean }) => M
}

export const SplitPane = <M, const S extends View.Input<M, unknown>, const E extends View.Input<M, unknown>>(
	h: Html.H<M>, options: SplitPaneOptions<M, S, E>,
) => h.div.attrs({ ...sx(styles.split), style: `--split:${options.width}px` }).children(
	h.div.attrs(sx(styles.pane, options.shown !== "start" && styles.hiddenStacked)).children(options.start),
	h.div.attrs({
		role: "separator", tabindex: "0", "aria-orientation": "vertical", "aria-label": options.label,
		"aria-valuenow": String(options.width), "aria-valuemin": String(SPLIT.min), "aria-valuemax": String(SPLIT.max),
		...sx(styles.handle),
	})
		.on("keydown", ({ key }) => (["ArrowLeft", "ArrowRight", "Home", "End"].includes(key) ? options.pressedKey(key) : undefined), { preventDefault: true })
		.onMount(DragSplit().pipe(Mount.map(options.dragged))),
	h.div.attrs(sx(styles.pane, styles.end, options.shown !== "end" && styles.hiddenStacked)).children(options.end),
)
