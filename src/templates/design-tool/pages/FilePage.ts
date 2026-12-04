import { Command, Component, Mount, Router, Subscription, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Queue, Schema, Stream } from "effect"
import * as Agent from "../../../agent/Agent.ts"
import { Button } from "../../../Button.ts"
import { canvasColor } from "../../../canvas/canvas.stylex.ts"
import { answerCanvas, CanvasState, canvasState, changeCanvas } from "../../../canvas/Editor.ts"
import { canRedo, canUndo } from "../../../canvas/History.ts"
import { InspectPanel } from "../../../canvas/InspectPanel.ts"
import { LayerTree } from "../../../canvas/LayerTree.ts"
import {
	alignChanges, type CanvasChange, distributeChanges, indexScene, patch, resizeChanges, type Shape, type ShapePatch,
} from "../../../canvas/Scene.ts"
import { designTools, ToolPalette } from "../../../canvas/ToolPalette.ts"
import { VersionHistory } from "../../../canvas/VersionHistory.ts"
import { CanvasMode, CanvasTool, CanvasViewport, CanvasViewportEvents, CanvasWire, framePresets } from "../../../canvas/Viewport.ts"
import { Avatar } from "../../../Glyph.ts"
import { Comments, CommentsEvents } from "../../../kit/Comments.ts"
import { makeRequestNonce } from "../../../kit/RequestNonce.ts"
import { Menu } from "../../../Menu.ts"
import { SegmentedControl } from "../../../SegmentedControl.ts"
import { sx } from "../../../Sx.ts"
import { color, font, radius, shadow, space } from "../../../tokens.stylex.ts"
import { Outcome } from "../../../domain/Outcome.ts"
import { DesignInspector, type NumberField, type PaintListName } from "../components/DesignInspector.ts"
import { detach, reinstance, variantsOf, variantWith } from "../components/instances.ts"
import { DesignFile, DesignPage, PinnedThread, resolveTokens, TokenMode } from "../domain/Design.ts"
import { DesignRoute, pageHref } from "../routes.ts"
import { Design, DesignLive } from "../services/Design.ts"
import { presenceTicks } from "../../shared/clock.ts"

// The design editor for one file: pages and layers on the left, the canvas with its floating tools
// in the middle, and the properties panel on the right, which follows the mode: design edits the
// selection, prototype links frames, inspect reads specs and code. Comments open from their pins,
// version history from the file menu, and the Present button plays the prototype. Edits apply at
// once and save in the background. Below 700px wide the file is view and comment only.

export const FilePageProps = Schema.Struct({
	/** the file as loaded: the page seeds its working copy from it */
	initialFile: DesignFile,
	page: Schema.String,
	/** a layer to select and bring into view */
	node: Schema.optional(Schema.String),
	now: Schema.String,
})
export type FilePageProps = typeof FilePageProps.Type

const Layout = Schema.Literals(["phone", "tablet", "desktop"])
type Layout = typeof Layout.Type

const FilePageModel = Schema.Struct({
	pages: Schema.Array(DesignPage),
	page: Schema.String,
	canvas: CanvasState,
	mode: CanvasMode,
	tokenMode: TokenMode,
	left: Schema.Literals(["layers", "assets"]),
	right: Schema.Literals(["design", "comments", "history"]),
	openPaint: Schema.NullOr(Schema.String),
	threads: Schema.Array(PinnedThread),
	activeThread: Schema.NullOr(Schema.String),
	draftPin: Schema.NullOr(Schema.Struct({ x: Schema.Number, y: Schema.Number, shape: Schema.NullOr(Schema.String) })),
	outcomes: Schema.Array(Outcome),
	wires: Schema.Array(CanvasWire),
	versions: DesignFile.fields.versions,
	viewing: Schema.NullOr(Schema.String),
	openRuns: Schema.Array(Schema.String),
	naming: Schema.NullOr(Schema.String),
	codeFormat: Schema.Literals(["css", "jsx"]),
	showLayers: Schema.Boolean,
	presenting: Schema.NullOr(Schema.String),
	shown: Schema.Record(Schema.String, Schema.String),
	save: Schema.Literals(["saved", "saving", "failed"]),
	saveSeq: Schema.Number,
	edit: Schema.Number,
	reveal: Schema.NullOr(Schema.String),
	layout: Layout,
	tick: Schema.Number,
	nonce: Schema.String,
})
type FilePageModel = typeof FilePageModel.Type

const Field = Schema.Literals(["x", "y", "w", "h", "rotation", "radius", "opacity", "gap", "strokeWidth"])
const List = Schema.Literals(["fills", "strokes"])
const Side = Schema.Literals(["top", "right", "bottom", "left"])
const TypeFieldS = Schema.Literals(["size", "weight", "lineHeight", "letterSpacing"])

export const FilePageMessage = UiSchema.TaggedEnum({
	RequestedCanvas: { event: CanvasViewportEvents },
	RequestedLayers: { event: Schema.Union([Schema.TaggedStruct("RequestedSelect", { ids: Schema.Array(Schema.String) }), Schema.TaggedStruct("RequestedChange", { changes: Schema.Array(Schema.Any) })]) },
	ChangedPage: { page: Schema.String },
	ChangedNode: { node: Schema.String },
	PickedTool: { tool: CanvasTool },
	PickedMode: { mode: CanvasMode },
	PickedTokenMode: { mode: TokenMode },
	PickedLeftTab: { tab: Schema.Literals(["layers", "assets"]) },
	PickedRightTab: { tab: Schema.Literals(["design", "comments", "history"]) },
	ClickedUndo: {},
	ClickedRedo: {},
	ToggledLayers: {},
	ClickedAsset: { id: Schema.String },
	// inspector
	EditedNumber: { field: Field, value: Schema.Number, live: Schema.Boolean },
	ShiftedNumber: { field: Field, by: Schema.Number, live: Schema.Boolean },
	PickedAlign: { edge: Schema.Literals(["left", "hcenter", "right", "top", "vcenter", "bottom"]) },
	PickedDistribute: { axis: Schema.Literals(["x", "y"]) },
	PickedSizing: { axis: Schema.Literals(["w", "h"]), value: Schema.Literals(["fixed", "hug", "fill"]) },
	ToggledClip: { clip: Schema.Boolean },
	PickedPreset: { preset: Schema.String },
	ToggledAutoLayout: { on: Schema.Boolean },
	PickedDirection: { direction: Schema.Literals(["row", "column"]) },
	PickedLayoutAlign: { x: Schema.Literals(["start", "center", "end"]), y: Schema.Literals(["start", "center", "end"]) },
	EditedPadding: { side: Side, value: Schema.Number, live: Schema.Boolean },
	ShiftedPadding: { side: Side, by: Schema.Number, live: Schema.Boolean },
	AddedPaint: { list: List },
	RemovedPaint: { list: List, id: Schema.String },
	ToggledPaint: { list: List, id: Schema.String, visible: Schema.Boolean },
	OpenedPaint: { key: Schema.NullOr(Schema.String) },
	ColoredPaint: { list: List, id: Schema.String, color: Schema.String, live: Schema.Boolean },
	TokenedPaint: { list: List, id: Schema.String, token: Schema.String, color: Schema.String },
	FadedPaint: { list: List, id: Schema.String, opacity: Schema.Number, live: Schema.Boolean },
	AddedEffect: {},
	RemovedEffect: { id: Schema.String },
	ToggledEffect: { id: Schema.String, visible: Schema.Boolean },
	PickedEffectKind: { id: Schema.String, kind: Schema.Literals(["drop-shadow", "inner-shadow", "blur"]) },
	EditedEffect: { id: Schema.String, field: Schema.Literals(["x", "y", "blur", "spread"]), value: Schema.Number, live: Schema.Boolean },
	PickedFamily: { family: Schema.String },
	EditedType: { field: TypeFieldS, value: Schema.Number, live: Schema.Boolean },
	ShiftedType: { field: TypeFieldS, by: Schema.Number, live: Schema.Boolean },
	PickedTextAlign: { align: Schema.Literals(["left", "center", "right"]) },
	PickedVariant: { prop: Schema.String, value: Schema.String },
	ClickedDetach: {},
	ClickedResetInstance: {},
	ClickedMainComponent: {},
	// prototype
	PickedLinkTarget: { from: Schema.String, to: Schema.String },
	ClickedRemoveLink: { id: Schema.String },
	ClickedPresent: {},
	RequestedPlayer: { event: CanvasViewportEvents },
	ClickedClosePlayer: {},
	// inspect
	PickedCodeFormat: { format: Schema.Literals(["css", "jsx"]) },
	// comments
	RequestedComments: { event: CommentsEvents },
	ClickedCloseThread: {},
	// versions
	PickedVersion: { id: Schema.String },
	ToggledVersionRun: { first: Schema.String },
	ClickedRestore: { id: Schema.String },
	ClickedBackToCurrent: {},
	ClickedNameVersion: { id: Schema.NullOr(Schema.String) },
	UpdatedVersionName: { name: Schema.String },
	SubmittedVersionName: {},
	CancelledVersionName: {},
	SucceededSaveVersion: { saved: Schema.Boolean },
	PickedFileMenu: { value: Schema.String },
	PickedPage: { page: Schema.String },
	// saving and presence
	SucceededSave: { seq: Schema.Number },
	FailedSave: { seq: Schema.Number },
	MeasuredWidth: { width: Schema.Number },
	Ticked: {},
})
export type FilePageMessage = typeof FilePageMessage.Type

export class SavePages extends Command.Service<SavePages>()("design-tool/SavePages", {
	args: { id: Schema.String, pages: Schema.Array(DesignPage), wires: Schema.Array(CanvasWire), at: Schema.String, seq: Schema.Number },
	success: FilePageMessage,
	mode: "switch",
}) {
	static readonly layer = this.toLayer(Design.useSync((design) => ({ id, pages, wires, at, seq }) =>
		// a burst of edits saves once, after it settles
		Effect.andThen(Effect.sleep("700 millis"), design.savePages(id, pages, wires, at)).pipe(Effect.match({
			onSuccess: () => FilePageMessage.SucceededSave({ seq }),
			onFailure: () => FilePageMessage.FailedSave({ seq }),
		}))))
}

export class SaveVersion extends Command.Service<SaveVersion>()("design-tool/SaveVersion", {
	args: { id: Schema.String, name: Schema.String, pages: Schema.Array(DesignPage), at: Schema.String },
	success: FilePageMessage,
}) {
	static readonly layer = this.toLayer(Design.useSync((design) => ({ id, name, pages, at }) =>
		design.saveVersion(id, name, pages, at).pipe(Effect.match({
			onSuccess: () => FilePageMessage.SucceededSaveVersion({ saved: true }),
			onFailure: () => FilePageMessage.SucceededSaveVersion({ saved: false }),
		}))))
}

/** A new comment's box takes focus as it opens, so people type at once. */
const FocusComposer = Mount.makeStream("FilePage.FocusComposer", { args: { open: Schema.String } }, (node: HTMLElement, _args, changes) =>
	changes.pipe(
		Stream.tap(({ open }) => Effect.sync(() => {
			if (open === "") return
			requestAnimationFrame(() => node.querySelector<HTMLTextAreaElement>("textarea")?.focus())
		})),
		Stream.drain,
	))

const MeasureWidth = Mount.makeStream("FilePage.MeasureWidth", {}, (node: HTMLElement) =>
	Stream.callback<FilePageMessage>((queue) =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const observer = new ResizeObserver(() => Queue.offerUnsafe(queue, FilePageMessage.MeasuredWidth({ width: node.clientWidth })))
				observer.observe(node)
				return observer
			}),
			(observer) => Effect.sync(() => observer.disconnect()),
		),
	).pipe(Stream.changes))

const layoutOf = (width: number): Layout => (width < 700 ? "phone" : width < 1100 ? "tablet" : "desktop")

// --- scene edits ----------------------------------------------------------------------------------

const selected = (m: FilePageModel) => {
	const index = indexScene(m.canvas.shapes)
	return m.canvas.selection.flatMap((id) => {
		const s = index.byId.get(id)
		return s === undefined ? [] : [s]
	})
}

const patchSelected = (m: FilePageModel, f: (s: Shape) => ShapePatch | null): ReadonlyArray<CanvasChange> => {
	const patches = selected(m).flatMap((s) => {
		const p = f(s)
		return p === null ? [] : [{ id: s.id, patch: p }]
	})
	return patches.length === 0 ? [] : [patch(patches)]
}

const allShapes = (m: FilePageModel) => m.pages.flatMap((p) => (p.id === m.page ? m.canvas.shapes : p.shapes))

const withPages = (m: FilePageModel): ReadonlyArray<DesignPage> => m.pages.map((p) => (p.id === m.page ? { ...p, shapes: m.canvas.shapes } : p))

const defaultEffect = (id: string) => ({ id, kind: "drop-shadow" as const, x: 0, y: 4, blur: 12, spread: 0, color: "#16181D29" })

// --- presence -------------------------------------------------------------------------------------

/** Where each collaborator's cursor is at a tick: drifting around the thread they're on. */
const peerCursor = (anchor: { readonly x: number; readonly y: number }, tick: number, seed: number) => {
	const t = tick * 0.35 + seed
	return { x: anchor.x + Math.cos(t) * 60 + Math.sin(t * 0.7) * 30, y: anchor.y + Math.sin(t * 1.3) * 40 }
}

// --- the page -------------------------------------------------------------------------------------

const styles = stylex.create({
	root: {
		containerType: "inline-size",
		position: "relative",
		display: "grid",
		gridTemplateRows: "48px minmax(0, 1fr)",
		height: "100%",
		minHeight: 0,
		backgroundColor: color.panel,
		color: color.fg,
		fontFamily: font.sans,
		overflow: "hidden",
	},
	top: {
		display: "flex",
		alignItems: "center",
		gap: space.md,
		minWidth: 0,
		paddingInline: space.md,
		borderBottomWidth: 1,
		borderBottomStyle: "solid",
		borderBottomColor: color.line,
	},
	file: { display: "grid", minWidth: 0, lineHeight: 1.2 },
	fileName: { fontSize: font.sm, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	fileMeta: { fontSize: font.xs, color: color.faint, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" },
	spacer: { flexGrow: 1 },
	faces: { display: "flex", alignItems: "center" },
	face: { display: "inline-flex", marginInlineStart: { default: -4, ":first-child": 0 }, borderRadius: radius.full, boxShadow: `0 0 0 2px ${color.panel}` },
	body: { position: "relative", display: "grid", gridTemplateColumns: "240px minmax(0, 1fr) 272px", minHeight: 0 },
	bodyTablet: { gridTemplateColumns: "minmax(0, 1fr) 248px" },
	bodyPhone: { gridTemplateColumns: "minmax(0, 1fr)" },
	left: {
		display: "flex",
		flexDirection: "column",
		minHeight: 0,
		borderInlineEndWidth: 1,
		borderInlineEndStyle: "solid",
		borderInlineEndColor: color.line,
		backgroundColor: color.panel,
	},
	leftOverlay: { position: "absolute", insetBlock: 0, insetInlineStart: 0, width: 260, zIndex: 3, boxShadow: shadow.lg },
	tabs: { paddingInline: space.md, paddingBlock: space.sm },
	pages: { display: "grid", gap: space.xxs, paddingInline: space.xs, paddingBottom: space.sm, borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	sectionLabel: { margin: 0, paddingInline: space.md, paddingBlock: space.xs, fontSize: font.xs, fontWeight: 600, color: color.faint },
	pageLink: {
		display: "flex",
		alignItems: "center",
		height: { default: 28, "@media (pointer: coarse)": 40 },
		paddingInline: space.md,
		borderRadius: radius.sm,
		color: color.fg,
		fontSize: font.xs,
		textDecoration: "none",
		backgroundColor: { default: "transparent", "@media (hover: hover) and (pointer: fine)": { default: "transparent", ":hover": color.hover } },
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: -2,
	},
	pageOn: { backgroundColor: color.selected, fontWeight: 600 },
	tree: { flexGrow: 1, minHeight: 0, display: "flex", flexDirection: "column" },
	assets: { display: "grid", gap: space.md, padding: space.md, overflowY: "auto", overscrollBehavior: "contain", fontSize: font.xs },
	assetButton: {
		display: "flex",
		alignItems: "center",
		gap: space.sm,
		width: "100%",
		height: 28,
		paddingInline: space.sm,
		borderWidth: 0,
		borderRadius: radius.sm,
		backgroundColor: { default: "transparent", "@media (hover: hover) and (pointer: fine)": { default: "transparent", ":hover": color.hover } },
		color: canvasColor.component,
		fontFamily: "inherit",
		fontSize: font.xs,
		textAlign: "start",
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	token: { display: "grid", gridTemplateColumns: "16px minmax(0, 1fr) auto", alignItems: "center", gap: space.sm, minHeight: 24 },
	chip: { width: 14, height: 14, borderRadius: 4, boxShadow: "inset 0 0 0 1px rgb(0 0 0 / 0.12)" },
	tokenValue: { color: color.faint, fontVariantNumeric: "tabular-nums" },
	stage: { position: "relative", minWidth: 0, minHeight: 0 },
	dock: { position: "absolute", insetInline: 0, bottom: space.lg, display: "flex", justifyContent: "center", paddingInline: space.lg, pointerEvents: "none", zIndex: 2 },
	banner: {
		position: "absolute",
		top: space.md,
		insetInline: 0,
		marginInline: "auto",
		width: "fit-content",
		maxWidth: "calc(100% - 32px)",
		display: "flex",
		alignItems: "center",
		gap: space.md,
		paddingBlock: space.xs,
		paddingInlineStart: space.lg,
		paddingInlineEnd: space.xs,
		borderRadius: radius.full,
		backgroundColor: color.overlay,
		color: color.fg,
		fontSize: font.xs,
		fontWeight: 500,
		boxShadow: shadow.lg,
		zIndex: 2,
	},
	right: {
		display: "flex",
		flexDirection: "column",
		minHeight: 0,
		overflowY: "auto",
		overscrollBehavior: "contain",
		borderInlineStartWidth: 1,
		borderInlineStartStyle: "solid",
		borderInlineStartColor: color.line,
		backgroundColor: color.panel,
	},
	rightSheet: {
		position: "absolute",
		insetInline: 0,
		bottom: 0,
		maxHeight: "60%",
		zIndex: 3,
		borderInlineStartWidth: 0,
		borderTopWidth: 1,
		borderTopStyle: "solid",
		borderTopColor: color.line,
		borderStartStartRadius: radius.xl,
		borderStartEndRadius: radius.xl,
		boxShadow: shadow.lg,
	},
	rightHead: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.sm, paddingInline: space.md, paddingBlock: space.sm, borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	empty: { margin: 0, padding: space.lg, color: color.faint, fontSize: font.xs, lineHeight: 1.5 },
	group: { display: "grid", gap: space.sm, padding: space.lg, borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line, fontSize: font.xs },
	groupTitle: { margin: 0, fontSize: font.xs, fontWeight: 600 },
	select: {
		width: "100%",
		height: 28,
		paddingInline: space.sm,
		borderWidth: 0,
		borderRadius: radius.sm,
		backgroundColor: color.raised,
		color: color.fg,
		fontFamily: "inherit",
		fontSize: { default: font.xs, "@media (pointer: coarse)": "1rem" },
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	nameInput: { height: 28, paddingInline: space.sm, borderWidth: 1, borderStyle: "solid", borderColor: color.focusRing, borderRadius: radius.sm, backgroundColor: color.panel, color: color.fg, fontFamily: "inherit", fontSize: { default: font.xs, "@media (pointer: coarse)": "1rem" } },
	player: { position: "absolute", inset: 0, zIndex: 5, display: "grid", gridTemplateRows: "48px minmax(0, 1fr)", backgroundColor: color.panel },
	playerBar: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.md, paddingInline: space.lg, borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line, fontSize: font.sm, fontWeight: 600 },
	hint: { color: color.faint, fontSize: font.xs },
})

const dyn = stylex.create({ fill: (backgroundColor: string) => ({ backgroundColor }) })

const FilePageAgent = Agent.contract({
	component: "FilePage",
	message: FilePageMessage,
	id: () => "design-file",
	label: (m: FilePageModel) => `Design file, ${m.pages.find((p) => p.id === m.page)?.name ?? ""}`,
	snapshot: {
		schema: Schema.Struct({ pages: Schema.Array(Schema.String), page: Schema.String, mode: Schema.String, threads: Schema.Number, versions: Schema.Array(Schema.String) }),
		from: (m: FilePageModel) => ({
			pages: m.pages.map((p) => `${p.id}: ${p.name}`),
			page: m.page,
			mode: m.mode,
			threads: m.threads.filter((t) => t.resolved !== true).length,
			versions: m.versions.slice(0, 6).map((v) => `${v.id}: ${v.name ?? "Autosave"}`),
		}),
	},
	actions: {
		PickedMode: { description: "Switch the editor's mode: design, prototype or inspect" },
		PickedTokenMode: { description: "Show the file's tokens in light or dark mode" },
		ClickedPresent: { description: "Play the prototype from the selected frame, or the first linked one" },
		PickedRightTab: { description: "Show the right panel's design, comments or history tab" },
	},
})

export const FilePageNoDeps = Html.component({
	name: "FilePage",
	props: FilePageProps,
	model: FilePageModel,
	message: FilePageMessage,
	restore: (model) => ({ ...model, openPaint: null, presenting: null, naming: null, draftPin: null, save: "saved" as const, tick: 0, nonce: makeRequestNonce() }),
}).make({
	init: ($) => {
		const file = $.props.initialFile
		const page = file.pages.find((p) => p.id === $.props.page) ?? file.pages[0]!
		const canvas = canvasState(page.shapes)
		return {
			pages: file.pages, page: page.id, canvas: $.props.node === undefined ? canvas : { ...canvas, selection: [$.props.node] },
			mode: "design" as const, tokenMode: "light" as const, left: "layers" as const, right: "design" as const, openPaint: null,
			threads: file.threads, activeThread: null, draftPin: null, outcomes: [], wires: file.wires, versions: file.versions, viewing: null,
			openRuns: [], naming: null, codeFormat: "css" as const, showLayers: false, presenting: null, shown: {}, save: "saved" as const, saveSeq: 0,
			edit: 0, reveal: $.props.node ?? null, layout: "desktop" as const, tick: 0, nonce: makeRequestNonce(),
		}
	},
	subscriptions: ($) => [
		FilePageAgent($),
		Subscription.make("FilePage.page", $.props.page, () => Stream.make(FilePageMessage.ChangedPage({ page: $.props.page }))),
		$.props.node !== undefined && Subscription.make("FilePage.node", $.props.node, () => Stream.make(FilePageMessage.ChangedNode({ node: $.props.node! }))),
		$.model.presenting === null && Subscription.make("FilePage.presence", null, () => presenceTicks("400 millis").pipe(Stream.map(() => FilePageMessage.Ticked()))),
	],
	update: ($, message: FilePageMessage) => {
		const m = $.model
		const p = $.props
		const viewOnly = m.layout === "phone" || m.viewing !== null
		const save = (next: FilePageModel) => {
			const seq = next.saveSeq + 1
			return $.set({ ...next, save: "saving", saveSeq: seq }).run(SavePages.make({ id: p.initialFile.id, pages: withPages(next), wires: next.wires, at: p.now, seq }))
		}
		const apply = (changes: ReadonlyArray<CanvasChange>, live = false, group?: string) => {
			if (changes.length === 0 || viewOnly) return $.set(m)
			const canvas = changeCanvas(m.canvas, changes, group === undefined ? {} : { group })
			const next = { ...m, canvas, edit: live ? m.edit : m.edit + 1 }
			return live ? $.set(next) : save(next)
		}
		const scrubGroup = (field: string) => `${field}:${m.edit}`
		// opens the page a layer is on, selects it and brings it into view
		const goTo = (id: string) => {
			const pages = withPages(m)
			const target = pages.find((x) => x.shapes.some((y) => y.id === id))
			if (target === undefined) return $.set(m)
			if (target.id === m.page) return $.set({ ...m, canvas: { ...m.canvas, selection: [id] }, reveal: `${id}:${m.edit}:${m.tick}`, left: "layers" })
			return $.set({ ...m, left: "layers" }).run(Router.push(DesignRoute, DesignRoute.Page({ params: { page: target.id }, search: { node: id } })).pipe(Command.asNoop))
		}
		const paintsOf = (list: PaintListName, f: (paints: ReadonlyArray<NonNullable<Shape["fills"]>[number]>, s: Shape) => ReadonlyArray<NonNullable<Shape["fills"]>[number]>) =>
			patchSelected(m, (s) => ({ [list]: f(s[list] ?? [], s) }))
		const paintAt = (list: PaintListName, id: string) => selected(m)[0]?.[list]?.findIndex((x) => x.id === id) ?? -1
		switch (message._tag) {
			case "RequestedCanvas": {
				const e = message.event
				switch (e._tag) {
					case "RequestedComment":
						return $.set({ ...m, draftPin: { x: e.x, y: e.y, shape: e.shape }, activeThread: null, right: "comments" })
					case "RequestedOpenPin":
						return $.set({ ...m, activeThread: e.id, draftPin: null, right: "comments" })
					case "RequestedLink":
						return save({ ...m, wires: [...m.wires.filter((w) => w.from !== e.from), { id: `w-${m.nonce.slice(0, 6)}-${m.wires.length}`, from: e.from, to: e.to, label: "On tap → Smart animate" }] })
					case "MovedPointer":
					case "LeftPointer":
					case "MovedCamera":
						return $.set(m)
					case "RequestedSelect":
						return $.set({ ...m, canvas: { ...m.canvas, selection: e.ids }, openPaint: null })
					case "RequestedTool":
						return $.set({ ...m, canvas: { ...m.canvas, tool: e.tool }, shown: { ...m.shown, ...groupOf(e.tool) } })
					default: {
						if (viewOnly && (e._tag === "RequestedChange" || e._tag === "RequestedCommand" || e._tag === "RequestedUndo" || e._tag === "RequestedRedo")) return $.set(m)
						const canvas = answerCanvas(m.canvas, e, `${m.nonce.slice(0, 6)}-c`)
						return canvas.shapes === m.canvas.shapes ? $.set({ ...m, canvas }) : save({ ...m, canvas, edit: m.edit + 1 })
					}
				}
			}
			case "RequestedLayers": {
				const e = message.event
				if (e._tag === "RequestedSelect") return $.set({ ...m, canvas: { ...m.canvas, selection: e.ids }, reveal: e.ids.length === 1 ? `${e.ids[0]}:${m.edit}:${m.tick}` : m.reveal })
				return apply(e.changes as ReadonlyArray<CanvasChange>)
			}
			case "ChangedPage": {
				if (message.page === m.page) return $.set(m)
				const page = m.pages.find((x) => x.id === message.page)
				if (page === undefined) return $.set(m)
				const pages = withPages(m)
				const shapes = pages.find((x) => x.id === page.id)!.shapes
				const node = p.node !== undefined && shapes.some((s) => s.id === p.node) ? p.node : null
				return $.set({ ...m, pages, page: page.id, canvas: { ...canvasState(shapes), tool: m.canvas.tool, selection: node === null ? [] : [node] }, openPaint: null, activeThread: null, draftPin: null, reveal: node === null ? null : `${node}:${m.tick}` })
			}
			case "ChangedNode":
				return $.set({ ...m, canvas: { ...m.canvas, selection: [message.node] }, reveal: `${message.node}:${m.tick}` })
			case "PickedTool":
				return $.set({ ...m, canvas: { ...m.canvas, tool: message.tool }, shown: { ...m.shown, ...groupOf(message.tool) } })
			case "PickedMode":
				return $.set({ ...m, mode: message.mode, right: "design", openPaint: null })
			case "PickedTokenMode":
				return $.set({ ...m, tokenMode: message.mode })
			case "PickedLeftTab":
				return $.set({ ...m, left: message.tab })
			case "PickedRightTab":
				return $.set({ ...m, right: message.tab })
			case "ClickedUndo":
				return viewOnly ? $.set(m) : save({ ...m, canvas: answerCanvas(m.canvas, { _tag: "RequestedUndo" }, "u"), edit: m.edit + 1 })
			case "ClickedRedo":
				return viewOnly ? $.set(m) : save({ ...m, canvas: answerCanvas(m.canvas, { _tag: "RequestedRedo" }, "r"), edit: m.edit + 1 })
			case "ToggledLayers":
				return $.set({ ...m, showLayers: !m.showLayers })
			case "ClickedAsset": {
				return goTo(message.id)
			}
			case "EditedNumber":
			case "ShiftedNumber": {
				const { field, live } = message
				const index = indexScene(m.canvas.shapes)
				const value = (s: Shape, current: number) => message._tag === "EditedNumber" ? message.value : current + message.by
				const parentOf = (s: Shape) => index.byId.get(s.parent ?? "")
				let changes: ReadonlyArray<CanvasChange>
				if (field === "x" || field === "y") {
					changes = selected(m).map((s) => {
						const offset = parentOf(s)?.[field] ?? 0
						const to = value(s, s[field] - offset) + offset
						return resizeChanges(m.canvas.shapes, [s.id], { x: s.x, y: s.y, w: s.w, h: s.h }, { x: field === "x" ? to : s.x, y: field === "y" ? to : s.y, w: s.w, h: s.h })
					})
				} else if (field === "w" || field === "h") {
					changes = selected(m).map((s) => {
						const to = Math.max(1, value(s, s[field]))
						return resizeChanges(m.canvas.shapes, [s.id], { x: s.x, y: s.y, w: s.w, h: s.h }, { x: s.x, y: s.y, w: field === "w" ? to : s.w, h: field === "h" ? to : s.h })
					})
				} else if (field === "opacity") {
					changes = patchSelected(m, (s) => ({ opacity: Math.min(1, Math.max(0, value(s, (s.opacity ?? 1) * 100) / 100)) }))
				} else if (field === "gap") {
					changes = patchSelected(m, (s) => (s.layout === undefined ? null : { layout: { ...s.layout, gap: Math.max(0, value(s, s.layout.gap)) } }))
				} else if (field === "rotation") {
					changes = patchSelected(m, (s) => ({ rotation: value(s, s.rotation ?? 0) }))
				} else if (field === "radius") {
					changes = patchSelected(m, (s) => ({ radius: Math.max(0, value(s, s.radius ?? 0)) }))
				} else {
					changes = patchSelected(m, (s) => ({ strokeWidth: Math.max(0, value(s, s.strokeWidth ?? 1)) }))
				}
				return apply(changes, live, scrubGroup(field))
			}
			case "PickedAlign":
				return apply(alignChanges(m.canvas.shapes, m.canvas.selection, message.edge))
			case "PickedDistribute":
				return apply(distributeChanges(m.canvas.shapes, m.canvas.selection, message.axis))
			case "PickedSizing":
				return apply(patchSelected(m, () => (message.axis === "w" ? { sizingW: message.value } : { sizingH: message.value })))
			case "ToggledClip":
				return apply(patchSelected(m, () => ({ clip: message.clip })))
			case "PickedPreset": {
				const preset = framePresets.find((x) => x.value === message.preset)
				return preset === undefined ? $.set(m) : apply(selected(m).map((s) => resizeChanges(m.canvas.shapes, [s.id], s, { ...s, w: preset.w, h: preset.h })))
			}
			case "ToggledAutoLayout":
				return apply(patchSelected(m, (s) => message.on
					? { layout: { direction: "column", gap: 12, padding: [16, 16, 16, 16], alignX: "start", alignY: "start" }, sizingW: s.sizingW ?? "fixed", sizingH: "hug" }
					: { layout: undefined, sizingW: undefined, sizingH: undefined }))
			case "PickedDirection":
				return apply(patchSelected(m, (s) => (s.layout === undefined ? null : { layout: { ...s.layout, direction: message.direction } })))
			case "PickedLayoutAlign":
				return apply(patchSelected(m, (s) => (s.layout === undefined ? null : { layout: { ...s.layout, alignX: message.x, alignY: message.y } })))
			case "EditedPadding":
			case "ShiftedPadding": {
				const i = ["top", "right", "bottom", "left"].indexOf(message.side)
				return apply(patchSelected(m, (s) => {
					if (s.layout === undefined) return null
					const padding = [...s.layout.padding] as [number, number, number, number]
					padding[i] = Math.max(0, message._tag === "EditedPadding" ? message.value : padding[i]! + message.by)
					return { layout: { ...s.layout, padding } }
				}), message.live, scrubGroup(`padding-${message.side}`))
			}
			case "AddedPaint": {
				const id = `${m.nonce.slice(0, 6)}-p${m.edit}`
				const list = message.list
				return apply(paintsOf(list, (paints) => [...paints, { id, color: list === "fills" ? "#D9D9D9" : "#16181D" }]))
			}
			case "RemovedPaint": {
				const at = paintAt(message.list, message.id)
				return apply(paintsOf(message.list, (paints) => paints.filter((_, i) => i !== at)))
			}
			case "ToggledPaint": {
				const at = paintAt(message.list, message.id)
				return apply(paintsOf(message.list, (paints) => paints.map((x, i) => (i === at ? { ...x, visible: message.visible } : x))))
			}
			case "OpenedPaint":
				return $.set({ ...m, openPaint: message.key })
			case "ColoredPaint": {
				const at = paintAt(message.list, message.id)
				return apply(paintsOf(message.list, (paints) => paints.map((x, i) => (i === at ? { id: x.id, color: message.color, ...(x.opacity !== undefined && { opacity: x.opacity }), ...(x.visible !== undefined && { visible: x.visible }) } : x))), message.live, scrubGroup(`paint-${message.id}`))
			}
			case "TokenedPaint": {
				const at = paintAt(message.list, message.id)
				return apply(paintsOf(message.list, (paints) => paints.map((x, i) => (i === at ? { ...x, color: message.color, token: message.token } : x))))
			}
			case "FadedPaint": {
				const at = paintAt(message.list, message.id)
				return apply(paintsOf(message.list, (paints) => paints.map((x, i) => (i === at ? { ...x, opacity: Math.round(message.opacity * 100) / 100 } : x))), message.live, scrubGroup(`fade-${message.id}`))
			}
			case "AddedEffect":
				return apply(patchSelected(m, (s) => ({ effects: [...(s.effects ?? []), defaultEffect(`${m.nonce.slice(0, 6)}-e${m.edit}`)] })))
			case "RemovedEffect":
				return apply(patchSelected(m, (s) => ({ effects: (s.effects ?? []).filter((e) => e.id !== message.id) })))
			case "ToggledEffect":
				return apply(patchSelected(m, (s) => ({ effects: (s.effects ?? []).map((e) => (e.id === message.id ? { ...e, visible: message.visible } : e)) })))
			case "PickedEffectKind":
				return apply(patchSelected(m, (s) => ({ effects: (s.effects ?? []).map((e) => (e.id === message.id ? { ...e, kind: message.kind } : e)) })))
			case "EditedEffect":
				return apply(patchSelected(m, (s) => ({ effects: (s.effects ?? []).map((e) => (e.id === message.id ? { ...e, [message.field]: message.field === "blur" ? Math.max(0, message.value) : message.value } : e)) })), message.live, scrubGroup(`effect-${message.id}-${message.field}`))
			case "PickedFamily":
				return apply(patchSelected(m, (s) => (s.font === undefined ? null : { font: { ...s.font, family: message.family } })))
			case "EditedType":
			case "ShiftedType": {
				const field = message.field
				return apply(patchSelected(m, (s) => {
					if (s.font === undefined) return null
					const v = message._tag === "EditedType" ? message.value : s.font[field] + message.by
					const font = { ...s.font, [field]: field === "size" ? Math.max(1, v) : v }
					// a text box grows with its type, so nothing gets cut off
					return field === "size" || field === "lineHeight" ? { font, h: Math.max(s.h, font.size * font.lineHeight * Math.max(1, (s.text ?? "").split("\n").length)) } : { font }
				}), message.live, scrubGroup(`type-${field}`))
			}
			case "PickedTextAlign":
				return apply(patchSelected(m, (s) => (s.font === undefined ? null : { font: { ...s.font, align: message.align } })))
			case "PickedVariant": {
				const s = selected(m)[0]
				if (s === undefined || s.component === undefined) return $.set(m)
				const next = variantWith(allShapes(m), s.component, message.prop, message.value)
				return next === undefined ? $.set(m) : apply(reinstance(m.canvas.shapes, allShapes(m), s.id, next.id))
			}
			case "ClickedResetInstance": {
				const s = selected(m)[0]
				return s?.component === undefined ? $.set(m) : apply(reinstance(m.canvas.shapes, allShapes(m), s.id, s.component))
			}
			case "ClickedDetach": {
				const s = selected(m)[0]
				return s === undefined ? $.set(m) : apply(detach(m.canvas.shapes, s.id))
			}
			case "ClickedMainComponent": {
				const main = selected(m)[0]?.component
				return main === undefined ? $.set(m) : goTo(main)
			}
			case "PickedLinkTarget":
				return save({ ...m, wires: [...m.wires.filter((w) => w.from !== message.from), ...(message.to === "" ? [] : [{ id: `w-${m.nonce.slice(0, 6)}-${m.edit}`, from: message.from, to: message.to, label: "On tap → Smart animate" }])], edit: m.edit + 1 })
			case "ClickedRemoveLink":
				return save({ ...m, wires: m.wires.filter((w) => w.id !== message.id), edit: m.edit + 1 })
			case "ClickedPresent": {
				const index = indexScene(m.canvas.shapes)
				const frames = (index.children.get(null) ?? []).filter((s) => s.kind === "frame")
				const sel = selected(m)[0]
				const top = sel === undefined ? undefined : [sel, ...frames].find((f) => f.parent === null || f.parent === undefined)
				const start = top?.kind === "frame" ? top.id : (frames.find((f) => m.wires.some((w) => w.to === f.id || indexScene(m.canvas.shapes).byId.get(w.from)?.parent === f.id)) ?? frames[0])?.id
				return start === undefined ? $.set(m) : $.set({ ...m, presenting: start })
			}
			case "RequestedPlayer": {
				const e = message.event
				if (e._tag !== "RequestedSelect" || m.presenting === null) return $.set(m)
				const index = indexScene(m.canvas.shapes)
				// a tap on a layer, or anything inside it, follows its link
				for (const id of e.ids) {
					let at: string | null = id
					while (at !== null) {
						const wire = m.wires.find((w) => w.from === at)
						if (wire !== undefined) return $.set({ ...m, presenting: wire.to })
						at = index.byId.get(at)?.parent ?? null
					}
				}
				return $.set(m)
			}
			case "ClickedClosePlayer":
				return $.set({ ...m, presenting: null })
			case "PickedCodeFormat":
				return $.set({ ...m, codeFormat: message.format })
			case "RequestedComments": {
				const e = message.event
				const meActor = { id: p.initialFile.me.id, name: p.initialFile.me.name, kind: p.initialFile.me.kind }
				switch (e._tag) {
					case "RequestedPost": {
						const comment = { id: `c-${e.request}`, actor: meActor, body: e.body, at: p.now, mine: true }
						const accepted = [...m.outcomes.slice(-10), { _tag: "Accepted" as const, request: e.request }]
						if (e.thread === null) {
							const pin = m.draftPin
							if (pin === null) return $.set(m)
							const thread: PinnedThread = { id: `t-${e.request}`, page: m.page, x: pin.x, y: pin.y, shape: pin.shape, comments: [comment] }
							return $.set({ ...m, threads: [...m.threads, thread], draftPin: null, activeThread: thread.id, outcomes: accepted })
						}
						return $.set({ ...m, threads: m.threads.map((t) => (t.id === e.thread ? { ...t, comments: [...t.comments, comment] } : t)), outcomes: accepted })
					}
					case "RequestedResolve":
						return $.set({ ...m, threads: m.threads.map((t) => (t.id === e.thread ? { ...t, resolved: e.resolved } : t)), activeThread: e.resolved ? null : m.activeThread })
					case "RequestedEdit":
						return $.set({ ...m, threads: m.threads.map((t) => ({ ...t, comments: t.comments.map((c) => (c.id === e.comment ? { ...c, body: e.body, edited: true } : c)) })), outcomes: [...m.outcomes.slice(-10), { _tag: "Accepted", request: e.request }] })
					case "RequestedDelete":
						return $.set({ ...m, threads: m.threads.map((t) => ({ ...t, comments: t.comments.filter((c) => c.id !== e.comment) })).filter((t) => t.comments.length > 0), outcomes: [...m.outcomes.slice(-10), { _tag: "Accepted", request: e.request }] })
					default:
						return $.set(m)
				}
			}
			case "ClickedCloseThread":
				return $.set({ ...m, activeThread: null, draftPin: null, right: "design" })
			case "PickedVersion": {
				const latest = m.versions[0]?.id
				if (message.id === latest) return $.set({ ...m, viewing: null })
				return p.initialFile.snapshots[message.id] === undefined ? $.set({ ...m, viewing: null }) : $.set({ ...m, viewing: message.id })
			}
			case "ToggledVersionRun":
				return $.set({ ...m, openRuns: m.openRuns.includes(message.first) ? m.openRuns.filter((x) => x !== message.first) : [...m.openRuns, message.first] })
			case "ClickedRestore": {
				const snapshot = p.initialFile.snapshots[message.id]
				if (snapshot === undefined) return $.set(m)
				const restoredPage = snapshot.find((x) => x.id === m.page) ?? snapshot[0]!
				// the restore is itself an edit, so undo brings the newer file back
				const canvas = changeCanvas(m.canvas, [{ _tag: "Remove", ids: m.canvas.shapes.filter((s) => (s.parent ?? null) === null).map((s) => s.id) }, { _tag: "Create", shapes: restoredPage.shapes }])
				return save({ ...m, pages: snapshot, page: restoredPage.id, canvas, viewing: null, edit: m.edit + 1 })
			}
			case "ClickedBackToCurrent":
				return $.set({ ...m, viewing: null })
			case "ClickedNameVersion":
				return $.set({ ...m, naming: "", right: "history" })
			case "UpdatedVersionName":
				return $.set({ ...m, naming: message.name })
			case "SubmittedVersionName": {
				const name = m.naming?.trim() ?? ""
				if (name === "") return $.set({ ...m, naming: null })
				return $.set({ ...m, naming: null, versions: [{ id: `v-${m.nonce.slice(0, 6)}-${m.edit}`, name, author: p.initialFile.me.name, at: p.now }, ...m.versions] })
					.run(SaveVersion.make({ id: p.initialFile.id, name, pages: withPages(m), at: p.now }))
			}
			case "CancelledVersionName":
				return $.set({ ...m, naming: null })
			case "SucceededSaveVersion":
				return $.set(m)
			case "PickedFileMenu":
				if (message.value === "history") return $.set({ ...m, right: "history" })
				if (message.value === "save-version") return $.set({ ...m, right: "history", naming: "" })
				if (message.value === "comments") return $.set({ ...m, right: "comments" })
				return $.set(m)
			case "PickedPage":
				return message.page === m.page ? $.set(m) : $.set(m).run(Router.push(DesignRoute, DesignRoute.Page({ params: { page: message.page } })).pipe(Command.asNoop))
			case "SucceededSave":
				return message.seq === m.saveSeq ? $.set({ ...m, save: "saved" }) : $.set(m)
			case "FailedSave":
				return message.seq === m.saveSeq ? $.set({ ...m, save: "failed" }) : $.set(m)
			case "MeasuredWidth": {
				const layout = layoutOf(message.width)
				if (layout === m.layout) return $.set(m)
				return $.set({ ...m, layout, mode: layout === "phone" ? "design" : m.mode, canvas: layout === "phone" && !["select", "hand", "comment"].includes(m.canvas.tool) ? { ...m.canvas, tool: "select" } : m.canvas })
			}
			case "Ticked":
				return $.set({ ...m, tick: m.tick + 1 })
		}
	},
	view: (h, m) => {
		const p = h.props
		const file = p.initialFile
		const phone = m.layout === "phone"
		const viewing = m.viewing === null ? null : file.snapshots[m.viewing] ?? null
		const sceneShapes = viewing === null ? m.canvas.shapes : (viewing.find((x) => x.id === m.page)?.shapes ?? [])
		const shapes = resolveTokens(sceneShapes, file.colors, m.tokenMode)
		const index = indexScene(m.canvas.shapes)
		const sel = viewing === null ? selected(m) : []
		const all = allShapes(m)
		const pageThreads = m.threads.filter((t) => t.page === m.page)
		const peers = file.collaborators.map((c, i) => {
			const thread = m.threads.filter((t) => t.page === m.page)[i]
			const anchor = thread === undefined ? { x: 200 + i * 300, y: 200 } : { x: thread.x + 40, y: thread.y + 60 }
			return { id: c.id, name: c.name.split(" ")[0]!, color: c.color, cursor: m.presenting === null ? peerCursor(anchor, m.tick, i * 2.1) : null, selection: thread?.shape === null || thread?.shape === undefined ? [] : [thread.shape] }
		})
		const tool = m.canvas.tool as CanvasTool
		const canEdit = !phone && viewing === null
		const tokenSwatches = file.colors.map((t) => ({ name: t.name, color: t[m.tokenMode] }))
		const docColors = [...new Set(all.flatMap((s) => (s.fills ?? []).filter((f) => f.token === undefined).map((f) => f.color.toUpperCase())))].slice(0, 16).map((c) => ({ name: c, color: c }))
		const page = m.pages.find((x) => x.id === m.page)
		const savedText = m.save === "saving" ? "Saving…" : m.save === "failed" ? "Couldn't save. Retrying with your next edit." : "Saved"
		const showLeft = m.layout === "desktop" || m.showLayers
		const activeThread = m.threads.find((t) => t.id === m.activeThread)
		const presenting = m.presenting === null ? undefined : index.byId.get(m.presenting)
		const playerShapes = presenting === undefined ? [] : resolveTokens([presenting, ...descendantsOfIndex(index, presenting.id)], file.colors, m.tokenMode)
		const frames = (index.children.get(null) ?? []).filter((s) => s.kind === "frame" && s.componentSet !== true)

		const leftPanel = h.aside.key("left").attrs({ "aria-label": "Pages and layers", ...sx(styles.left, m.layout !== "desktop" && styles.leftOverlay) }).children(
			h.div.attrs(sx(styles.tabs)).children(SegmentedControl(h, {
				key: "left-tab", label: "Left panel", size: "sm", fullWidth: true, value: m.left,
				options: [{ value: "layers", label: "Layers" }, { value: "assets", label: "Assets" }],
				onPick: (tab) => FilePageMessage.PickedLeftTab({ tab: tab === "assets" ? "assets" : "layers" }),
			})),
			m.left === "layers"
				? [
					h.nav.key("pages").attrs({ "aria-label": "Pages", ...sx(styles.pages) }).children(
						h.p.attrs(sx(styles.sectionLabel)).children("Pages"),
						m.pages.map((pg) => h.a.key(pg.id).attrs({ href: pageHref(pg.id), "aria-current": pg.id === m.page ? "page" : undefined, ...sx(styles.pageLink, pg.id === m.page && styles.pageOn) }).children(pg.name)),
					),
					h.div.key("tree").attrs(sx(styles.tree)).children(LayerTree(h, {
						key: `layers-${m.page}`,
						props: { label: `Layers on ${page?.name ?? "page"}`, shapes: sceneShapes, selection: m.canvas.selection, readOnly: !canEdit, agentId: "design-layers" },
						onEmit: (event) => FilePageMessage.RequestedLayers({ event: event as never }),
					})),
				]
				: h.div.key("assets").attrs(sx(styles.assets)).children(
					h.p.attrs(sx(styles.sectionLabel)).children("Components"),
					m.pages.flatMap((pg) => (pg.id === m.page ? m.canvas.shapes : pg.shapes).filter((s) => s.componentSet === true || (s.kind === "component" && (s.parent ?? null) === null)))
						.map((s) => h.button.key(s.id).attrs({ type: "button", ...sx(styles.assetButton) }).on("click", FilePageMessage.ClickedAsset({ id: s.id })).children(s.componentSet === true ? `❖ ${s.name}` : `◇ ${s.name}`)),
					h.p.attrs(sx(styles.sectionLabel)).children("Color"),
					SegmentedControl(h, { key: "token-mode", label: "Token mode", size: "sm", fullWidth: true, value: m.tokenMode, options: [{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }], onPick: (mode) => FilePageMessage.PickedTokenMode({ mode: mode === "dark" ? "dark" : "light" }) }),
					file.colors.map((t) => h.div.key(t.name).attrs(sx(styles.token)).children(
						h.span.attrs({ "aria-hidden": "true", ...sx(styles.chip, dyn.fill(t[m.tokenMode])) }), h.span.children(t.name), h.span.attrs(sx(styles.tokenValue)).children(t[m.tokenMode]),
					)),
					h.p.attrs(sx(styles.sectionLabel)).children("Numbers"),
					file.numbers.map((t) => h.div.key(t.name).attrs(sx(styles.token)).children(h.span(), h.span.children(t.name), h.span.attrs(sx(styles.tokenValue)).children(String(t.value)))),
					h.p.attrs(sx(styles.sectionLabel)).children("Text styles"),
					file.text.map((t) => h.div.key(t.name).attrs(sx(styles.token)).children(h.span(), h.span.children(t.name), h.span.attrs(sx(styles.tokenValue)).children(`${t.size}/${t.lineHeight}`))),
				),
		)

		const designPanel = () => {
			if (m.mode === "inspect") {
				const s = sel[0] ?? null
				return InspectPanel(h, {
					shape: s === null ? null : resolveTokens([s], file.colors, m.tokenMode)[0]!,
					parent: s === null ? null : index.byId.get(s.parent ?? "") ?? null,
					...(s?.component !== undefined && { main: all.find((x) => x.id === s.component)! }),
					format: m.codeFormat,
					onFormat: (format) => FilePageMessage.PickedCodeFormat({ format }),
				})
			}
			if (m.mode === "prototype") {
				const s = sel[0]
				if (s === undefined) return h.p.attrs(sx(styles.empty)).children(m.wires.length === 0 ? "Select a layer, then drag its + onto a frame to link them." : `${m.wires.length === 1 ? "1 link" : `${m.wires.length} links`} on this page. Select a layer to change its link, or press Present.`)
				const wire = m.wires.find((w) => w.from === s.id)
				return h.div.attrs(sx(styles.group)).children(
					h.h3.attrs(sx(styles.groupTitle)).children("Interaction"),
					h.label.attrs({ for: "link-target", ...sx(styles.hint) }).children("On tap, navigate to"),
					h.select.attrs({ id: "link-target", ...sx(styles.select) })
						.on("change", ({ value }) => FilePageMessage.PickedLinkTarget({ from: s.id, to: value }))
						.children(
							h.option.attrs({ value: "" }).selected(wire === undefined).children("None"),
							frames.filter((f) => f.id !== s.id).map((f) => h.option.key(f.id).attrs({ value: f.id }).selected(wire?.to === f.id).children(f.name)),
						),
					wire !== undefined && h.p.attrs(sx(styles.hint)).children("Smart animate · 300ms ease out"),
					wire !== undefined && Button(h, { size: "sm", emphasis: "ghost" }).on("click", FilePageMessage.ClickedRemoveLink({ id: wire.id })).children("Remove link"),
				)
			}
			if (sel.length === 0) {
				return [
					h.div.key("page").attrs(sx(styles.group)).children(
						h.h3.attrs(sx(styles.groupTitle)).children(page?.name ?? "Page"),
						h.p.attrs(sx(styles.hint)).children("Select a layer to edit it. Press F to draw a frame, R for a rectangle, T for text."),
					),
					h.div.key("mode").attrs(sx(styles.group)).children(
						h.h3.attrs(sx(styles.groupTitle)).children("Token mode"),
						SegmentedControl(h, { key: "token-mode-right", label: "Token mode", size: "sm", fullWidth: true, value: m.tokenMode, options: [{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }], onPick: (mode) => FilePageMessage.PickedTokenMode({ mode: mode === "dark" ? "dark" : "light" }) }),
					),
				]
			}
			const one = sel.length === 1 ? sel[0]! : null
			const variants = one?.component === undefined ? null : variantsOf(all, one.component)
			const main = one?.component === undefined ? undefined : all.find((x) => x.id === one.component)
			return DesignInspector(h, {
				shapes: sel,
				parents: sel.map((s) => index.byId.get(s.parent ?? "") ?? null),
				mainName: main === undefined ? undefined : variants !== null ? variants.set.name : main.name,
				variants: variants?.props,
				currentVariant: main?.variant,
				openPaint: m.openPaint,
				swatches: docColors,
				tokens: tokenSwatches,
				on: inspectorEvents,
			})
		}

		const rightPanel = h.aside.key("right").attrs({ "aria-label": "Properties", ...sx(styles.right, phone && styles.rightSheet) }).onMount(FocusComposer({ open: m.draftPin === null ? "" : `${m.draftPin.x},${m.draftPin.y}` })).children(
			!phone && h.div.attrs(sx(styles.rightHead)).children(SegmentedControl(h, {
				key: "right-tab", label: "Right panel", size: "sm", fullWidth: true, value: m.right,
				options: [{ value: "design", label: "Properties" }, { value: "comments", label: "Comments" }, { value: "history", label: "History" }],
				onPick: (tab) => FilePageMessage.PickedRightTab({ tab: tab === "comments" ? "comments" : tab === "history" ? "history" : "design" }),
			})),
			m.right === "design" && designPanel(),
			m.right === "comments" && [
				h.div.key("comments-head").attrs(sx(styles.rightHead)).children(
					h.span.attrs(sx(styles.groupTitle)).children(m.draftPin !== null ? "New comment" : activeThread !== undefined ? "Thread" : `${pageThreads.filter((t) => t.resolved !== true).length} open on this page`),
					(activeThread !== undefined || m.draftPin !== null || phone) && Button(h, { size: "sm", emphasis: "ghost" }).on("click", FilePageMessage.ClickedCloseThread()).children("Close"),
				),
				Comments(h, {
					key: m.draftPin !== null ? "comments-new" : `comments-${m.activeThread ?? "all"}`,
					props: {
						label: `Comments on ${page?.name ?? "page"}`,
						agentId: "design-comments",
						threads: m.draftPin !== null ? [] : activeThread !== undefined ? [activeThread] : pageThreads.filter((t) => t.resolved !== true),
						me: { id: file.me.id, name: file.me.name, kind: file.me.kind },
						mentionables: file.collaborators.map((c) => ({ id: c.id, name: c.name, kind: c.kind })),
						newThread: m.draftPin !== null,
						empty: "No open comments. Press C and click the canvas to add one.",
						outcomes: m.outcomes,
						now: p.now,
					},
					onEmit: (event) => FilePageMessage.RequestedComments({ event }),
				}),
			],
			m.right === "history" && [
				m.naming !== null
					? h.div.key("naming").attrs(sx(styles.group)).children(
						h.label.attrs({ for: "version-name", ...sx(styles.groupTitle) }).children("Name this version"),
						h.input.attrs({ id: "version-name", type: "text", placeholder: "Handoff — sprint 15", ...sx(styles.nameInput) }).value(m.naming)
							.on("input", ({ value }) => FilePageMessage.UpdatedVersionName({ name: value }))
							.on("keydown", ({ key }) => (key === "Enter" ? FilePageMessage.SubmittedVersionName() : key === "Escape" ? FilePageMessage.CancelledVersionName() : undefined), { preventDefault: true }),
						h.div.attrs(sx(styles.tabs)).children(
							Button(h, { size: "sm", tone: "primary" }).on("click", FilePageMessage.SubmittedVersionName()).children("Save version"),
							Button(h, { size: "sm", emphasis: "ghost" }).on("click", FilePageMessage.CancelledVersionName()).children("Cancel"),
						),
					)
					: !phone && h.div.key("save-version").attrs(sx(styles.tabs)).children(Button(h, { size: "sm" }).on("click", FilePageMessage.ClickedNameVersion({ id: null })).children("Save version")),
				VersionHistory(h, {
					versions: m.versions,
					current: m.viewing,
					open: m.openRuns,
					now: p.now,
					onPick: (id) => FilePageMessage.PickedVersion({ id }),
					onToggleRun: (first) => FilePageMessage.ToggledVersionRun({ first }),
					...(!phone && { onRestore: (id: string) => FilePageMessage.ClickedRestore({ id }) }),
				}),
			],
		)

		const showRight = !phone || m.activeThread !== null || m.draftPin !== null || m.right !== "design"

		return h.div.attrs({ "data-design-file": "", ...sx(styles.root) }).onMount(MeasureWidth()).children(
			h.header.attrs(sx(styles.top)).children(
				m.layout !== "desktop" && !phone && Button(h, { size: "sm", emphasis: "ghost" }).attrs({ "aria-expanded": m.showLayers ? "true" : "false" }).on("click", FilePageMessage.ToggledLayers()).children("Layers"),
				Menu(h, {
					key: "file-menu",
					props: {
						label: "File",
						emphasis: "ghost",
						size: "sm",
						entries: [
							{ _tag: "Item", value: "history", label: "Version history" },
							{ _tag: "Item", value: "save-version", label: "Save version…", disabled: phone },
							{ _tag: "Item", value: "comments", label: "Comments" },
							...(m.layout !== "desktop" ? [{ _tag: "Separator" as const }, { _tag: "Radio" as const, group: "page", label: "Pages", value: m.page, options: m.pages.map((pg) => ({ value: pg.id, label: pg.name })) }] : []),
						],
					},
					onEmit: (event) => (event._tag === "Picked" ? FilePageMessage.PickedFileMenu({ value: event.value }) : event._tag === "PickedRadio" ? FilePageMessage.PickedPage({ page: event.value }) : undefined),
				}),
				h.div.attrs(sx(styles.file)).children(
					h.span.attrs(sx(styles.fileName)).children(file.name),
					h.span.attrs({ role: "status", ...sx(styles.fileMeta) }).children(phone ? `${file.project} · View only` : `${file.project} · ${page?.name ?? ""} · ${savedText}`),
				),
				h.div.attrs(sx(styles.spacer)),
				// on a tablet the toolbar keeps its tools, and the mode moves up here
				m.layout === "tablet" && SegmentedControl(h, { key: "mode-top", label: "Mode", size: "sm", value: m.mode, options: [{ value: "design", label: "Design" }, { value: "prototype", label: "Prototype" }, { value: "inspect", label: "Inspect" }], onPick: (mode) => FilePageMessage.PickedMode({ mode: mode === "prototype" ? "prototype" : mode === "inspect" ? "inspect" : "design" }) }),
				h.div.attrs({ role: "group", "aria-label": "People in this file", ...sx(styles.faces) }).children(
					[...file.collaborators, file.me].map((c) => h.span.key(c.id).attrs({ title: c.name, ...sx(styles.face) }).children(Avatar(h, { id: c.id, name: c.name }, 24))),
				),
				!phone && Button(h, { size: "sm" }).on("click", FilePageMessage.ClickedPresent()).children("Present"),
				Button(h, { size: "sm", tone: "primary" }).children("Share"),
			),
			h.div.attrs(sx(styles.body, m.layout === "tablet" && styles.bodyTablet, phone && styles.bodyPhone)).children(
				!phone && showLeft && leftPanel,
				h.main.key("stage").attrs({ "aria-label": "Canvas", ...sx(styles.stage) }).children(
					CanvasViewport(h, {
						key: `canvas-${m.page}`,
						props: {
							label: `${file.name}, ${page?.name ?? ""}`,
							shapes,
							selection: viewing === null ? m.canvas.selection : [],
							tool: viewing === null ? tool : "select",
							mode: viewing !== null ? "inspect" : m.mode,
							can: canEdit ? ["edit", "comment"] : ["comment"],
							peers,
							pins: pageThreads.filter((t) => t.resolved !== true).map((t) => ({ id: t.id, x: t.x, y: t.y, author: t.comments[0]?.actor.name ?? "", color: file.collaborators.find((c) => c.id === t.comments[0]?.actor.id)?.color ?? file.me.color, count: t.comments.length, preview: t.comments[0]?.body ?? "" })),
							activePin: m.activeThread,
							wires: m.wires,
							reveal: m.reveal,
							idPrefix: `${file.id}-${m.nonce.slice(0, 4)}`,
							agentId: "design-canvas",
						},
						onEmit: (event) => FilePageMessage.RequestedCanvas({ event }),
					}),
					viewing !== null && h.div.attrs({ role: "status", ...sx(styles.banner) }).children(
						`Viewing ${m.versions.find((v) => v.id === m.viewing)?.name ?? "an earlier version"}`,
						!phone && Button(h, { size: "sm" }).on("click", FilePageMessage.ClickedRestore({ id: m.viewing! })).children("Restore"),
						Button(h, { size: "sm", emphasis: "ghost" }).on("click", FilePageMessage.ClickedBackToCurrent()).children("Back to current"),
					),
					h.div.attrs(sx(styles.dock)).children(ToolPalette(h, {
						tool: viewing === null ? tool : "select",
						groups: phone ? designTools.filter((g) => g.id === "pointer" || g.id === "comment") : designTools,
						shown: m.shown as Readonly<Record<string, CanvasTool>>,
						onPick: (picked) => FilePageMessage.PickedTool({ tool: picked }),
						...(m.layout === "desktop" && { mode: { value: m.mode, options: ["design", "prototype", "inspect"] as const, onPick: (mode: CanvasMode) => FilePageMessage.PickedMode({ mode }) } }),
						...(canEdit && { end: [
							h.button.key("undo").attrs({ type: "button", "aria-label": "Undo", title: "Undo (⌘Z)", ...sx(undoStyles.button) }).disabled(!canUndo(m.canvas.history)).on("click", FilePageMessage.ClickedUndo()).children("↶"),
							h.button.key("redo").attrs({ type: "button", "aria-label": "Redo", title: "Redo (⇧⌘Z)", ...sx(undoStyles.button) }).disabled(!canRedo(m.canvas.history)).on("click", FilePageMessage.ClickedRedo()).children("↷"),
						] }),
					})),
				),
				showRight && rightPanel,
			),
			presenting !== undefined && h.div.key("player").attrs({ role: "dialog", "aria-label": `Prototype: ${presenting.name}`, ...sx(styles.player) }).children(
				h.div.attrs(sx(styles.playerBar)).children(
					h.span.children(presenting.name),
					Button(h, { size: "sm" }).on("click", FilePageMessage.ClickedClosePlayer()).children("Close"),
				),
				CanvasViewport(h, {
					key: "player",
					props: { label: `Prototype, ${presenting.name}`, shapes: playerShapes, selection: [], tool: "select", mode: "inspect", can: [], background: "plain", reveal: `${presenting.id}`, agentId: "design-player" },
					onEmit: (event) => FilePageMessage.RequestedPlayer({ event }),
				}),
			),
		)
	},
})

const descendantsOfIndex = (index: ReturnType<typeof indexScene>, id: string): ReadonlyArray<Shape> => {
	const out: Array<Shape> = []
	const walk = (parent: string) => { for (const c of index.children.get(parent) ?? []) { out.push(c); walk(c.id) } }
	walk(id)
	return out
}

const undoStyles = stylex.create({
	button: {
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

const groupOf = (tool: CanvasTool): Record<string, string> => {
	const group = designTools.find((g) => g.tools.some((t) => t.tool === tool))
	return group === undefined ? {} : { [group.id]: tool }
}

const inspectorEvents = {
	number: (field: NumberField, value: number, live: boolean) => FilePageMessage.EditedNumber({ field, value, live }),
	shift: (field: NumberField, by: number, live: boolean) => FilePageMessage.ShiftedNumber({ field, by, live }),
	align: (edge: "left" | "hcenter" | "right" | "top" | "vcenter" | "bottom") => FilePageMessage.PickedAlign({ edge }),
	distribute: (axis: "x" | "y") => FilePageMessage.PickedDistribute({ axis }),
	sizing: (axis: "w" | "h", value: "fixed" | "hug" | "fill") => FilePageMessage.PickedSizing({ axis, value }),
	clip: (clip: boolean) => FilePageMessage.ToggledClip({ clip }),
	preset: (preset: string) => FilePageMessage.PickedPreset({ preset }),
	autoLayout: (on: boolean) => FilePageMessage.ToggledAutoLayout({ on }),
	direction: (direction: "row" | "column") => FilePageMessage.PickedDirection({ direction }),
	layoutAlign: (x: "start" | "center" | "end", y: "start" | "center" | "end") => FilePageMessage.PickedLayoutAlign({ x, y }),
	padding: (side: "top" | "right" | "bottom" | "left", value: number, live: boolean) => FilePageMessage.EditedPadding({ side, value, live }),
	paddingShift: (side: "top" | "right" | "bottom" | "left", by: number, live: boolean) => FilePageMessage.ShiftedPadding({ side, by, live }),
	addPaint: (list: PaintListName) => FilePageMessage.AddedPaint({ list }),
	removePaint: (list: PaintListName, id: string) => FilePageMessage.RemovedPaint({ list, id }),
	togglePaint: (list: PaintListName, id: string, visible: boolean) => FilePageMessage.ToggledPaint({ list, id, visible }),
	openPaint: (key: string | null) => FilePageMessage.OpenedPaint({ key }),
	colorPaint: (list: PaintListName, id: string, c: string, live: boolean) => FilePageMessage.ColoredPaint({ list, id, color: c, live }),
	tokenPaint: (list: PaintListName, id: string, token: string, c: string) => FilePageMessage.TokenedPaint({ list, id, token, color: c }),
	fadePaint: (list: PaintListName, id: string, opacity: number, live: boolean) => FilePageMessage.FadedPaint({ list, id, opacity, live }),
	addEffect: FilePageMessage.AddedEffect(),
	removeEffect: (id: string) => FilePageMessage.RemovedEffect({ id }),
	toggleEffect: (id: string, visible: boolean) => FilePageMessage.ToggledEffect({ id, visible }),
	effectKind: (id: string, kind: "drop-shadow" | "inner-shadow" | "blur") => FilePageMessage.PickedEffectKind({ id, kind }),
	effectField: (id: string, field: "x" | "y" | "blur" | "spread", value: number, live: boolean) => FilePageMessage.EditedEffect({ id, field, value, live }),
	family: (family: string) => FilePageMessage.PickedFamily({ family }),
	type: (field: "size" | "weight" | "lineHeight" | "letterSpacing", value: number, live: boolean) => FilePageMessage.EditedType({ field, value, live }),
	typeShift: (field: "size" | "weight" | "lineHeight" | "letterSpacing", by: number, live: boolean) => FilePageMessage.ShiftedType({ field, by, live }),
	textAlign: (align: "left" | "center" | "right") => FilePageMessage.PickedTextAlign({ align }),
	variant: (prop: string, value: string) => FilePageMessage.PickedVariant({ prop, value }),
	detach: FilePageMessage.ClickedDetach(),
	reset: FilePageMessage.ClickedResetInstance(),
	goToMain: FilePageMessage.ClickedMainComponent(),
}

/** The editor with its save Commands' service. */
export const FilePage = FilePageNoDeps.pipe(Component.provide(Layer.mergeAll(SavePages.layer, SaveVersion.layer).pipe(Layer.provideMerge(DesignLive))))
