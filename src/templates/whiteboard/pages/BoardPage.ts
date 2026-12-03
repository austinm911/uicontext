import { Command, Component, Mount, Subscription, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Queue, Schema, Stream } from "effect"
import * as Agent from "../../../agent/Agent.ts"
import { Button } from "../../../Button.ts"
import { answerCanvas, CanvasState, canvasState, changeCanvas } from "../../../canvas/Editor.ts"
import { canRedo, canUndo } from "../../../canvas/History.ts"
import { indexScene, isConnector, Shape } from "../../../canvas/Scene.ts"
import { defaultDrawStyle, styleChanges, StylePanel, type StylePick, withStyle } from "../../../canvas/StylePanel.ts"
import { boardTools, ToolPalette } from "../../../canvas/ToolPalette.ts"
import { CanvasTool, CanvasViewport, CanvasViewportEvents, DrawStyle } from "../../../canvas/Viewport.ts"
import { Avatar } from "../../../Glyph.ts"
import { Comments, CommentsEvents } from "../../../kit/Comments.ts"
import { makeRequestNonce } from "../../../kit/RequestNonce.ts"
import { sx } from "../../../Sx.ts"
import { color, font, radius, shadow, space } from "../../../tokens.stylex.ts"
import { Outcome } from "../../../domain/Outcome.ts"
import { Board, BoardThread } from "../domain/Board.ts"
import { sectionHref } from "../routes.ts"
import { Boards, BoardsLive } from "../services/Boards.ts"

// The board: sections listed on the left (each jumps the canvas there), the canvas with its tools
// along the bottom, the style panel beside them while drawing or with something selected, a minimap,
// and the people on the board. Comments open from their pins. Everything people draw saves in the
// background. On a phone the board is view and comment only.

export const BoardPageProps = Schema.Struct({
	initialBoard: Board,
	/** a section to bring into view */
	section: Schema.optional(Schema.String),
	now: Schema.String,
})

const BoardPageModel = Schema.Struct({
	canvas: CanvasState,
	style: DrawStyle,
	threads: Schema.Array(BoardThread),
	activeThread: Schema.NullOr(Schema.String),
	draftPin: Schema.NullOr(Schema.Struct({ x: Schema.Number, y: Schema.Number, shape: Schema.NullOr(Schema.String) })),
	outcomes: Schema.Array(Outcome),
	shown: Schema.Record(Schema.String, Schema.String),
	reveal: Schema.NullOr(Schema.String),
	phone: Schema.Boolean,
	save: Schema.Literals(["saved", "saving", "failed"]),
	saveSeq: Schema.Number,
	tick: Schema.Number,
	nonce: Schema.String,
})
type BoardPageModel = typeof BoardPageModel.Type

const BoardPageMessage = UiSchema.TaggedEnum({
	RequestedCanvas: { event: CanvasViewportEvents },
	ChangedSection: { section: Schema.String },
	PickedTool: { tool: CanvasTool },
	PickedStyle: { pick: Schema.Any },
	ClickedUndo: {},
	ClickedRedo: {},
	ClickedFitAll: {},
	RequestedComments: { event: CommentsEvents },
	ClickedCloseThread: {},
	SucceededSave: { seq: Schema.Number },
	FailedSave: { seq: Schema.Number },
	MeasuredWidth: { width: Schema.Number },
	Ticked: {},
})
type BoardPageMessage = typeof BoardPageMessage.Type

export class SaveShapes extends Command.Service<SaveShapes>()("whiteboard/SaveShapes", {
	args: { id: Schema.String, shapes: Schema.Array(Shape), seq: Schema.Number },
	success: BoardPageMessage,
	mode: "switch",
}) {
	static readonly layer = this.toLayer(Boards.useSync((boards) => ({ id, shapes, seq }) =>
		// a burst of strokes saves once, after it settles
		Effect.andThen(Effect.sleep("700 millis"), boards.saveShapes(id, shapes)).pipe(Effect.match({
			onSuccess: () => BoardPageMessage.SucceededSave({ seq }),
			onFailure: () => BoardPageMessage.FailedSave({ seq }),
		}))))
}

/** A new comment's box takes focus as it opens, so people type at once. */
const FocusComposer = Mount.makeStream("BoardPage.FocusComposer", { args: { open: Schema.String } }, (node: HTMLElement, _args, changes) =>
	changes.pipe(
		Stream.tap(({ open }) => Effect.sync(() => {
			if (open === "") return
			requestAnimationFrame(() => node.querySelector<HTMLTextAreaElement>("textarea")?.focus())
		})),
		Stream.drain,
	))

const MeasureWidth = Mount.makeStream("BoardPage.MeasureWidth", {}, (node: HTMLElement) =>
	Stream.callback<BoardPageMessage>((queue) =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const observer = new ResizeObserver(() => Queue.offerUnsafe(queue, BoardPageMessage.MeasuredWidth({ width: node.clientWidth })))
				observer.observe(node)
				return observer
			}),
			(observer) => Effect.sync(() => observer.disconnect()),
		),
	).pipe(Stream.changes))

const drawing: ReadonlySet<string> = new Set(["pen", "highlighter", "rect", "ellipse", "arrow", "line", "text", "sticky"])

const styles = stylex.create({
	root: { containerType: "inline-size", display: "grid", gridTemplateRows: "48px minmax(0, 1fr)", height: "100%", minHeight: 0, backgroundColor: color.panel, color: color.fg, fontFamily: font.sans, overflow: "hidden" },
	top: { display: "flex", alignItems: "center", gap: space.md, minWidth: 0, paddingInline: space.lg, borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	title: { display: "grid", minWidth: 0, lineHeight: 1.2 },
	name: { fontSize: font.sm, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	meta: { fontSize: font.xs, color: color.faint, whiteSpace: "nowrap" },
	spacer: { flexGrow: 1 },
	faces: { display: "flex", alignItems: "center" },
	face: { display: "inline-flex", marginInlineStart: { default: -4, ":first-child": 0 }, borderRadius: radius.full, boxShadow: `0 0 0 2px ${color.panel}` },
	body: { position: "relative", display: "grid", gridTemplateColumns: "200px minmax(0, 1fr)", minHeight: 0 },
	bodyComments: { gridTemplateColumns: "200px minmax(0, 1fr) 300px" },
	bodyPhone: { gridTemplateColumns: "minmax(0, 1fr)" },
	sections: { display: "grid", alignContent: "start", gap: space.xxs, padding: space.sm, borderInlineEndWidth: 1, borderInlineEndStyle: "solid", borderInlineEndColor: color.line, overflowY: "auto", overscrollBehavior: "contain" },
	label: { margin: 0, paddingInline: space.sm, paddingBlock: space.xs, fontSize: font.xs, fontWeight: 600, color: color.faint },
	section: {
		display: "flex",
		alignItems: "center",
		minHeight: { default: 28, "@media (pointer: coarse)": 40 },
		paddingInline: space.sm,
		borderRadius: radius.sm,
		color: color.fg,
		fontSize: font.xs,
		textDecoration: "none",
		overflow: "hidden",
		textOverflow: "ellipsis",
		whiteSpace: "nowrap",
		backgroundColor: { default: "transparent", "@media (hover: hover) and (pointer: fine)": { default: "transparent", ":hover": color.hover } },
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: -2,
	},
	sectionButton: { width: "100%", borderWidth: 0, fontFamily: "inherit", textAlign: "start", cursor: "pointer", marginTop: space.sm, color: color.muted },
	stage: { display: "grid", gridTemplateColumns: "minmax(0, 1fr)", minWidth: 0, minHeight: 0 },
	stageStyled: { gridTemplateColumns: "minmax(0, 1fr) 232px" },
	canvasCell: { position: "relative", minWidth: 0, minHeight: 0 },
	styleDock: { minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", padding: space.md, borderInlineStartWidth: 1, borderInlineStartStyle: "solid", borderInlineStartColor: color.line, backgroundColor: color.panel },
	styleFlat: { width: "100%", padding: 0, boxShadow: "none", backgroundColor: "transparent" },
	dock: { position: "absolute", insetInline: 0, bottom: space.lg, display: "flex", justifyContent: "center", paddingInline: space.lg, pointerEvents: "none", zIndex: 2 },
	comments: { display: "flex", flexDirection: "column", minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", borderInlineStartWidth: 1, borderInlineStartStyle: "solid", borderInlineStartColor: color.line },
	commentsSheet: { position: "absolute", insetInline: 0, bottom: 0, maxHeight: "60%", zIndex: 3, backgroundColor: color.panel, borderStartStartRadius: radius.xl, borderStartEndRadius: radius.xl, boxShadow: shadow.lg },
	commentsHead: { display: "flex", alignItems: "center", justifyContent: "space-between", paddingInline: space.md, paddingBlock: space.sm, borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line, fontSize: font.xs, fontWeight: 600 },
	undo: {
		display: "grid",
		placeItems: "center",
		width: { default: 32, "@media (pointer: coarse)": 44 },
		height: { default: 36, "@media (pointer: coarse)": 44 },
		padding: 0,
		borderWidth: 0,
		borderRadius: radius.md,
		backgroundColor: { default: "transparent", "@media (hover: hover) and (pointer: fine)": { default: "transparent", ":hover:not(:disabled)": color.hover } },
		color: { default: color.fg, ":disabled": color.faint },
		fontSize: font.lg,
		cursor: { default: "pointer", ":disabled": "default" },
		flexShrink: 0,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
})

const peerCursor = (anchor: { readonly x: number; readonly y: number }, tick: number, seed: number) => {
	const t = tick * 0.35 + seed
	return { x: anchor.x + Math.cos(t) * 80 + Math.sin(t * 0.6) * 40, y: anchor.y + Math.sin(t * 1.2) * 50 }
}

const BoardPageAgent = Agent.contract({
	component: "BoardPage",
	message: BoardPageMessage,
	id: () => "board",
	label: () => "Whiteboard",
	snapshot: {
		schema: Schema.Struct({ tool: Schema.String, threads: Schema.Number }),
		from: (m: BoardPageModel) => ({ tool: m.canvas.tool, threads: m.threads.filter((t) => t.resolved !== true).length }),
	},
	actions: {
		PickedTool: { description: "Pick a tool: select, hand, pen, highlighter, eraser, sticky, rect, ellipse, arrow, line, text, frame, laser, comment" },
		ClickedFitAll: { description: "Bring the whole board into view" },
	},
})

export const BoardPageNoDeps = Html.component({
	name: "BoardPage",
	props: BoardPageProps,
	model: BoardPageModel,
	message: BoardPageMessage,
	restore: (model) => ({ ...model, draftPin: null, save: "saved" as const, tick: 0, nonce: makeRequestNonce() }),
}).make({
	init: ($) => ({
		canvas: canvasState($.props.initialBoard.shapes), style: defaultDrawStyle, threads: $.props.initialBoard.threads, activeThread: null, draftPin: null,
		outcomes: [], shown: {}, reveal: $.props.section ?? null, phone: false, save: "saved" as const, saveSeq: 0, tick: 0, nonce: makeRequestNonce(),
	}),
	subscriptions: ($) => [
		BoardPageAgent($),
		$.props.section !== undefined && Subscription.make("BoardPage.section", $.props.section, () => Stream.make(BoardPageMessage.ChangedSection({ section: $.props.section! }))),
		Subscription.make("BoardPage.presence", null, () => Stream.tick("400 millis").pipe(Stream.map(() => BoardPageMessage.Ticked()))),
	],
	update: ($, message: BoardPageMessage) => {
		const m = $.model
		const p = $.props
		const save = (next: BoardPageModel) => {
			const seq = next.saveSeq + 1
			return $.set({ ...next, save: "saving", saveSeq: seq }).run(SaveShapes.make({ id: p.initialBoard.id, shapes: next.canvas.shapes, seq }))
		}
		const groupOf = (tool: string) => {
			const group = boardTools.find((g) => g.tools.some((t) => t.tool === tool))
			return group === undefined ? {} : { [group.id]: tool }
		}
		switch (message._tag) {
			case "RequestedCanvas": {
				const e = message.event
				switch (e._tag) {
					case "RequestedComment":
						return $.set({ ...m, draftPin: { x: e.x, y: e.y, shape: e.shape }, activeThread: null })
					case "RequestedOpenPin":
						return $.set({ ...m, activeThread: e.id, draftPin: null })
					case "RequestedTool":
						return $.set({ ...m, canvas: { ...m.canvas, tool: e.tool }, shown: { ...m.shown, ...groupOf(e.tool) } })
					case "RequestedSelect":
						return $.set({ ...m, canvas: { ...m.canvas, selection: e.ids } })
					case "RequestedLink":
					case "MovedPointer":
					case "LeftPointer":
					case "MovedCamera":
						return $.set(m)
					default: {
						if (m.phone) return $.set(m)
						const canvas = answerCanvas(m.canvas, e, `${m.nonce.slice(0, 6)}-c`)
						return canvas.shapes === m.canvas.shapes ? $.set({ ...m, canvas }) : save({ ...m, canvas })
					}
				}
			}
			case "ChangedSection":
				return $.set({ ...m, reveal: `${message.section}:${m.tick}` })
			case "PickedTool":
				return $.set({ ...m, canvas: { ...m.canvas, tool: message.tool }, shown: { ...m.shown, ...groupOf(message.tool) } })
			case "PickedStyle": {
				const pick = message.pick as StylePick
				const style = withStyle(m.style, pick)
				const changes = styleChanges(m.canvas.shapes, m.canvas.selection, style, pick)
				const next = { ...m, style }
				return changes.length === 0 || m.phone ? $.set(next) : save({ ...next, canvas: changeCanvas(m.canvas, changes) })
			}
			case "ClickedUndo":
				return m.phone ? $.set(m) : save({ ...m, canvas: answerCanvas(m.canvas, { _tag: "RequestedUndo" }, "u") })
			case "ClickedRedo":
				return m.phone ? $.set(m) : save({ ...m, canvas: answerCanvas(m.canvas, { _tag: "RequestedRedo" }, "r") })
			case "ClickedFitAll":
				return $.set({ ...m, reveal: `all:${m.tick}` })
			case "RequestedComments": {
				const e = message.event
				const me = { id: p.initialBoard.me.id, name: p.initialBoard.me.name, kind: p.initialBoard.me.kind }
				const accepted = (request: string) => [...m.outcomes.slice(-10), { _tag: "Accepted" as const, request }]
				switch (e._tag) {
					case "RequestedPost": {
						const comment = { id: `c-${e.request}`, actor: me, body: e.body, at: p.now, mine: true }
						if (e.thread === null) {
							if (m.draftPin === null) return $.set(m)
							const thread: BoardThread = { id: `t-${e.request}`, ...m.draftPin, comments: [comment] }
							return $.set({ ...m, threads: [...m.threads, thread], draftPin: null, activeThread: thread.id, outcomes: accepted(e.request) })
						}
						return $.set({ ...m, threads: m.threads.map((t) => (t.id === e.thread ? { ...t, comments: [...t.comments, comment] } : t)), outcomes: accepted(e.request) })
					}
					case "RequestedResolve":
						return $.set({ ...m, threads: m.threads.map((t) => (t.id === e.thread ? { ...t, resolved: e.resolved } : t)), activeThread: e.resolved ? null : m.activeThread })
					default:
						return $.set(m)
				}
			}
			case "ClickedCloseThread":
				return $.set({ ...m, activeThread: null, draftPin: null })
			case "SucceededSave":
				return message.seq === m.saveSeq ? $.set({ ...m, save: "saved" }) : $.set(m)
			case "FailedSave":
				return message.seq === m.saveSeq ? $.set({ ...m, save: "failed" }) : $.set(m)
			case "MeasuredWidth": {
				const phone = message.width < 700
				return phone === m.phone ? $.set(m) : $.set({ ...m, phone, canvas: phone && !["select", "hand", "comment", "laser"].includes(m.canvas.tool) ? { ...m.canvas, tool: "select" } : m.canvas })
			}
			case "Ticked":
				return $.set({ ...m, tick: m.tick + 1 })
		}
	},
	view: (h, m) => {
		const p = h.props
		const board = p.initialBoard
		const index = indexScene(m.canvas.shapes)
		const sections = (index.children.get(null) ?? []).filter((s) => s.kind === "frame")
		const tool = m.canvas.tool as CanvasTool
		const sel = m.canvas.selection.flatMap((id) => { const s = index.byId.get(id); return s === undefined ? [] : [s] })
		const showStyle = !m.phone && (drawing.has(tool) || (tool === "select" && sel.length > 0 && sel.every((s) => s.kind !== "frame")))
		const thread = m.threads.find((t) => t.id === m.activeThread)
		const showComments = thread !== undefined || m.draftPin !== null
		const peers = board.members.map((member, i) => {
			const anchor = m.threads[i] ?? { x: 300 + i * 400, y: 300 }
			return { id: member.id, name: member.name.split(" ")[0]!, color: member.color, cursor: peerCursor({ x: anchor.x + 60, y: anchor.y + 80 }, m.tick, i * 2.3) }
		})
		const savedText = m.phone ? "View only" : m.save === "saving" ? "Saving…" : m.save === "failed" ? "Couldn't save. Retrying with your next edit." : "Saved"
		return h.div.attrs({ "data-board": "", ...sx(styles.root) }).onMount(MeasureWidth()).children(
			h.header.attrs(sx(styles.top)).children(
				h.div.attrs(sx(styles.title)).children(
					h.span.attrs(sx(styles.name)).children(board.name),
					h.span.attrs({ role: "status", ...sx(styles.meta) }).children(`${board.team} · ${savedText}`),
				),
				h.div.attrs(sx(styles.spacer)),
				h.div.attrs({ role: "group", "aria-label": "People on this board", ...sx(styles.faces) }).children(
					[...board.members, board.me].map((c) => h.span.key(c.id).attrs({ title: c.name, ...sx(styles.face) }).children(Avatar(h, { id: c.id, name: c.name }, 24))),
				),
				Button(h, { size: "sm", tone: "primary" }).children("Share"),
			),
			h.div.attrs(sx(styles.body, showComments && !m.phone && styles.bodyComments, m.phone && styles.bodyPhone)).children(
				!m.phone && h.nav.key("sections").attrs({ "aria-label": "Sections", ...sx(styles.sections) }).children(
					h.p.attrs(sx(styles.label)).children("Sections"),
					sections.map((s) => h.a.key(s.id).attrs({ href: sectionHref(s.id), ...sx(styles.section) }).children(s.name)),
					h.button.attrs({ type: "button", ...sx(styles.section, styles.sectionButton) }).on("click", BoardPageMessage.ClickedFitAll()).children("Whole board"),
				),
				h.main.key("stage").attrs({ "aria-label": "Board", ...sx(styles.stage, showStyle && styles.stageStyled) }).children(h.div.key("canvas").attrs(sx(styles.canvasCell)).children(
					CanvasViewport(h, {
						key: "board",
						props: {
							label: board.name,
							shapes: m.canvas.shapes,
							selection: m.canvas.selection,
							tool,
							can: m.phone ? ["comment"] : ["edit", "comment"],
							peers,
							pins: m.threads.filter((t) => t.resolved !== true).map((t) => ({ id: t.id, x: t.x, y: t.y, author: t.comments[0]?.actor.name ?? "", color: board.members.find((x) => x.id === t.comments[0]?.actor.id)?.color ?? board.me.color, count: t.comments.length, preview: t.comments[0]?.body ?? "" })),
							activePin: m.activeThread,
							drawStyle: m.style,
							minimap: true,
							reveal: m.reveal,
							idPrefix: `${board.id}-${m.nonce.slice(0, 4)}`,
							agentId: "board-canvas",
						},
						onEmit: (event) => BoardPageMessage.RequestedCanvas({ event }),
					}),
					h.div.attrs(sx(styles.dock)).children(ToolPalette(h, {
						tool,
						groups: m.phone ? boardTools.filter((g) => g.id === "pointer" || g.id === "laser").concat([{ id: "comment", tools: [{ tool: "comment", label: "Comment", shortcut: "c" }] }]) : [...boardTools, { id: "comment", tools: [{ tool: "comment", label: "Comment", shortcut: "c" }] }],
						shown: m.shown as Readonly<Record<string, CanvasTool>>,
						onPick: (picked) => BoardPageMessage.PickedTool({ tool: picked }),
						...(!m.phone && { end: [
							h.button.key("undo").attrs({ type: "button", "aria-label": "Undo", title: "Undo (⌘Z)", ...sx(styles.undo) }).disabled(!canUndo(m.canvas.history)).on("click", BoardPageMessage.ClickedUndo()).children("↶"),
							h.button.key("redo").attrs({ type: "button", "aria-label": "Redo", title: "Redo (⇧⌘Z)", ...sx(styles.undo) }).disabled(!canRedo(m.canvas.history)).on("click", BoardPageMessage.ClickedRedo()).children("↷"),
						] }),
					})),
				),
					// docked beside the board, so it never covers what is selected
					showStyle && h.div.key("style").attrs(sx(styles.styleDock)).children(StylePanel(h, {
						value: m.style,
						onPick: (pick) => BoardPageMessage.PickedStyle({ pick }),
						show: { route: tool === "arrow" || tool === "line" || sel.some(isConnector), sticky: tool === "sticky" || sel.some((s) => s.kind === "sticky") },
						style: styles.styleFlat,
					})),
				),
				showComments && h.aside.key("comments").attrs({ "aria-label": "Comments", ...sx(styles.comments, m.phone && styles.commentsSheet) }).onMount(FocusComposer({ open: m.draftPin === null ? "" : `${m.draftPin.x},${m.draftPin.y}` })).children(
					h.div.attrs(sx(styles.commentsHead)).children(
						m.draftPin !== null ? "New comment" : "Comment",
						Button(h, { size: "sm", emphasis: "ghost" }).on("click", BoardPageMessage.ClickedCloseThread()).children("Close"),
					),
					Comments(h, {
						key: m.draftPin !== null ? "new" : `thread-${m.activeThread}`,
						props: {
							label: `Comments on ${board.name}`,
							agentId: "board-comments",
							threads: thread === undefined ? [] : [thread],
							me: { id: board.me.id, name: board.me.name, kind: board.me.kind },
							mentionables: board.members.map((x) => ({ id: x.id, name: x.name, kind: x.kind })),
							newThread: m.draftPin !== null,
							outcomes: m.outcomes,
							now: p.now,
						},
						onEmit: (event) => BoardPageMessage.RequestedComments({ event }),
					}),
				),
			),
		)
	},
})

export const BoardPage = BoardPageNoDeps.pipe(Component.provide(SaveShapes.layer.pipe(Layer.provideMerge(BoardsLive))))
