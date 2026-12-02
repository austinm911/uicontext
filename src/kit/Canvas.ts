import { Component, Mount, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { SortableList } from "@effect/ui-kit"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import * as Agent from "../agent/Agent.ts"
import { Button } from "../Button.ts"
import { sx } from "../Sx.ts"
import { color, font, motion, radius, shadow, space } from "../tokens.stylex.ts"
import { Tone } from "../variants.ts"
import { Outcome, pendingOf, refusalOf } from "../domain/Outcome.ts"
import { Can } from "../domain/Permission.ts"
import { RunStatus } from "../domain/Run.ts"
import { AgentAvatar, AgentPicture } from "./AgentEditor.ts"
import { Tip } from "../Tip.ts"
import { Skeleton } from "./States.ts"
import { ConfirmDialog, Notice, NoticeView, StatusBadge } from "./Status.ts"

// K-CANVAS: a workflow as a column of steps under its trigger, with paths that branch into side-by-side
// columns. The layout is CSS flex and the connectors are borders, so there are no absolute positions
// and no inline styles. Each step is a real button that selects it. Each sequence of steps is an
// `@effect/ui-kit` SortableList: drag a step by its handle, or activate the handle and move it with
// the arrow keys (announced). "+" between steps asks to add one there.
//
// The app owns the workflow: selecting, adding, moving and removing are events; the steps come back
// through props.

/**
 * Whether a step is set up to run. Setup is a step's configuration, not an execution, so it has its
 * own words: ready, attention (needs setup before it can run) and error (its setup broke, such as an
 * expired account).
 */
export const CanvasStepSetup = Schema.Literals(["ready", "attention", "error"])
export type CanvasStepSetup = typeof CanvasStepSetup.Type

/** A step shows either its setup or, after a test or a run, its RunStatus. */
export const CanvasStepStatus = Schema.Literals([...CanvasStepSetup.literals, ...RunStatus.literals])
export type CanvasStepStatus = typeof CanvasStepStatus.Type

/** What can be done to one step; absent allows both. */
export const CanvasStepAction = Schema.Literals(["move", "remove"])
export type CanvasStepAction = typeof CanvasStepAction.Type

export interface CanvasStep {
	readonly id: string
	readonly kind: "trigger" | "action" | "filter" | "paths" | "delay" | "ai" | "code"
	/** "1", "3A.1"; shown before the title */
	readonly number?: string | undefined
	/** what it does: "New form response" */
	readonly title: string
	/** the app or service: "Forms", "CRM" */
	readonly app?: string | undefined
	readonly picture?: AgentPicture | undefined
	readonly status?: CanvasStepStatus | undefined
	/** why it needs attention or failed: "Choose an account" */
	readonly statusText?: string | undefined
	/**
	 * What may be done to this step: leave "move" out to keep it in place (siblings may still move
	 * across its position), "remove" out to prevent removing it directly. Absent allows both.
	 */
	readonly can?: ReadonlyArray<CanvasStepAction> | undefined
	/** a mark that it changed: { tone: "info", label: "Edited by the assistant" } */
	readonly badge?: { readonly tone: Tone; readonly label: string } | undefined
	/** a paths step's branches */
	readonly paths?: ReadonlyArray<CanvasPath> | undefined
}
export interface CanvasPath {
	readonly id: string
	/** "Path A: Big company" */
	readonly label: string
	readonly steps: ReadonlyArray<CanvasStep>
}

export const CanvasStep: Schema.Codec<CanvasStep> = Schema.Struct({
	id: Schema.String,
	kind: Schema.Literals(["trigger", "action", "filter", "paths", "delay", "ai", "code"]),
	number: Schema.optional(Schema.String),
	title: Schema.String,
	app: Schema.optional(Schema.String),
	picture: Schema.optional(AgentPicture),
	status: Schema.optional(CanvasStepStatus),
	statusText: Schema.optional(Schema.String),
	can: Schema.optional(Can(CanvasStepAction.literals)),
	badge: Schema.optional(Schema.Struct({ tone: Tone, label: Schema.String })),
	paths: Schema.optional(Schema.Array(Schema.suspend((): Schema.Codec<CanvasPath> => CanvasPath))),
})
export const CanvasPath: Schema.Codec<CanvasPath> = Schema.Struct({
	id: Schema.String,
	label: Schema.String,
	steps: Schema.Array(Schema.suspend((): Schema.Codec<CanvasStep> => CanvasStep)),
})

/** The sequence a step lives in: the main column, or a path by its id. */
export const ROOT = "root"

export const WorkflowCanvasProps = Schema.Struct({
	/** the workflow's id, which names it to agents */
	id: Schema.String,
	/** the workflow's name, read by screen readers and agents */
	label: Schema.String,
	/** the trigger first, then the steps; a paths step carries its branches */
	steps: Schema.Array(CanvasStep),
	/** `loading` shows placeholder steps while the workflow loads */
	status: Schema.optional(Schema.Literals(["loading", "ready"])),
	/** the id of the step whose setup is open */
	selected: Schema.optional(Schema.NullOr(Schema.String)),
	/** what the viewer may do to the steps: add, move or remove them */
	can: Schema.Array(Schema.Literals(["add", "move", "remove"])),
	/** at most this many steps in all */
	maxSteps: Schema.optional(Schema.Number),
	/** why it can't be changed, with an action that opens it for editing: "Edit workflow" */
	readOnly: Schema.optional(Schema.Struct({ notice: Notice, editLabel: Schema.optional(Schema.String) })),
	/** the app's answer to the request in flight; the request id is the action ("add", "move", "remove") */
	outcome: Schema.optional(Schema.NullOr(Outcome)),
	/** the id agents know this canvas by; `canvas:<id>` by default */
	agentId: Schema.optional(Schema.String),
})
export type WorkflowCanvasProps = typeof WorkflowCanvasProps.Type

// `tip` is the step whose move handle shows its tooltip
const WorkflowCanvasModel = Schema.Struct({ confirming: Schema.NullOr(Schema.String), tip: Schema.NullOr(Schema.String) })
type WorkflowCanvasModel = typeof WorkflowCanvasModel.Type

const WorkflowCanvasMessage = UiSchema.TaggedEnum({
	ClickedStep: { step: Schema.String },
	ClickedAdd: { path: Schema.String, index: Schema.Number },
	MovedStep: { path: Schema.String, from: Schema.Number, to: Schema.Number },
	ClickedRemove: { step: Schema.String },
	ConfirmedRemove: {},
	ClickedCancelRemove: {},
	ClickedEdit: {},
	RequestedOpenHandleTip: { step: Schema.String },
	RequestedCloseHandleTip: { step: Schema.String },
})

export const WorkflowCanvasEvents = UiSchema.TaggedEnum({
	/** a step was clicked: open its setup */
	RequestedSelect: { step: Schema.String },
	/** add a step in `path` (`"root"` for the main column) at `index` */
	RequestedAdd: { path: Schema.String, index: Schema.Number },
	/** move the step at `from` in `path` to `to` (in `"root"`, indices count the trigger) */
	RequestedMove: { path: Schema.String, from: Schema.Number, to: Schema.Number },
	/** remove a step, after the person confirmed */
	RequestedRemove: { step: Schema.String },
	/** the workflow is read-only: open it for editing */
	RequestedEdit: {},
})

const allSteps = (steps: ReadonlyArray<CanvasStep>): ReadonlyArray<CanvasStep> =>
	steps.flatMap((s) => [s, ...(s.paths ?? []).flatMap((p) => allSteps(p.steps))])
const allPaths = (steps: ReadonlyArray<CanvasStep>): ReadonlyArray<CanvasPath> =>
	steps.flatMap((s) => (s.paths ?? []).flatMap((p) => [p, ...allPaths(p.steps)]))
const sequence = (p: WorkflowCanvasProps, path: string) =>
	path === ROOT ? p.steps : allPaths(p.steps).find((x) => x.id === path)?.steps
const stepOf = (p: WorkflowCanvasProps, id: string) => allSteps(p.steps).find((s) => s.id === id)

const stepAllows = (step: CanvasStep | undefined, action: CanvasStepAction) =>
	step?.can === undefined || step.can.includes(action)
const editable = (p: WorkflowCanvasProps) => p.readOnly === undefined && pendingOf(p.outcome) === null
const full = (p: WorkflowCanvasProps) => p.maxSteps !== undefined && allSteps(p.steps).length >= p.maxSteps
const canAdd = (p: WorkflowCanvasProps) => editable(p) && p.can.includes("add") && !full(p)
const canMove = (p: WorkflowCanvasProps) => editable(p) && p.can.includes("move")
const hasMoveSource = (steps: ReadonlyArray<CanvasStep>) =>
	steps.length > 1 && steps.some((step) => stepAllows(step, "move"))
const allowsRemoval = (step: CanvasStep) => step.kind !== "trigger" && stepAllows(step, "remove")
const canRemove = (p: WorkflowCanvasProps, step: CanvasStep | undefined) =>
	step !== undefined && allowsRemoval(step) && editable(p) && p.can.includes("remove")

const blockedDrag: Html.DragSourceOptions = { data: {}, preventDefault: "always" }

const rootOffset = (steps: ReadonlyArray<CanvasStep>) => (steps[0]?.kind === "trigger" ? 1 : 0)

/** Why a move can't happen, or undefined. The trigger stays first. */
const moveProblem = (p: WorkflowCanvasProps, path: string, from: number, to: number) => {
	const steps = sequence(p, path)
	if (steps === undefined) return `${path} isn't a sequence here.`
	const first = path === ROOT ? rootOffset(steps) : 0
	if (!Number.isInteger(from) || !Number.isInteger(to) || from < first || to < first || from >= steps.length || to >= steps.length) {
		return `Positions run from ${first} to ${steps.length - 1}${first === 1 ? "; the trigger stays first" : ""}.`
	}
	if (steps[from] !== undefined && !stepAllows(steps[from], "move")) return "This step can't be moved."
	return from === to ? "The step is already there." : undefined
}
const addProblem = (p: WorkflowCanvasProps, path: string, index: number) => {
	const steps = sequence(p, path)
	if (steps === undefined) return `${path} isn't a sequence here.`
	const first = path === ROOT ? rootOffset(steps) : 0
	return index < first || index > steps.length ? `Add at a position from ${first} to ${steps.length}.` : undefined
}

const kindWords: Record<CanvasStep["kind"], string> = {
	trigger: "Trigger",
	action: "Action",
	filter: "Filter",
	paths: "Paths",
	delay: "Delay",
	ai: "AI",
	code: "Code",
}
const statusTone: Record<CanvasStepStatus, Tone> = {
	ready: "success",
	attention: "warning",
	error: "danger",
	running: "info",
	succeeded: "success",
	failed: "danger",
	skipped: "neutral",
	queued: "neutral",
	waiting: "warning",
	stopped: "neutral",
	refused: "danger",
}
const statusWords: Record<CanvasStepStatus, string> = {
	ready: "Ready",
	attention: "Needs setup",
	error: "Error",
	running: "Running",
	succeeded: "Succeeded",
	failed: "Failed",
	skipped: "Skipped",
	queued: "Queued",
	waiting: "Waiting",
	stopped: "Stopped",
	refused: "Refused",
}

const outline = (steps: ReadonlyArray<CanvasStep>, depth: number): ReadonlyArray<string> =>
	steps.flatMap((s) => [
		`${"  ".repeat(depth)}${s.number ?? ""} ${kindWords[s.kind]}: ${s.title}${s.app === undefined ? "" : ` (${s.app})`}${s.status === undefined ? "" : ` [${s.status}]`} #${s.id}`.trim(),
		...(s.paths ?? []).flatMap((p) => [`${"  ".repeat(depth + 1)}${p.label} #${p.id}`, ...outline(p.steps, depth + 2)]),
	])

/** Agents read the outline, select, add, move and remove steps; removing needs a person's confirmation. */
const WorkflowCanvasAgent = Agent.contract({
	component: "WorkflowCanvas",
	message: WorkflowCanvasMessage,
	id: (props: WorkflowCanvasProps) => props.agentId ?? `canvas:${props.id}`,
	label: (_model: WorkflowCanvasModel, props: WorkflowCanvasProps) => props.label,
	snapshot: {
		schema: Schema.Struct({
			outline: Schema.Array(Schema.String),
			more: Schema.Number,
			selected: Schema.NullOr(Schema.String),
			readOnly: Schema.NullOr(Schema.String),
			outcome: Schema.NullOr(Outcome),
		}),
		from: (_m: WorkflowCanvasModel, p: WorkflowCanvasProps) => {
			const lines = outline(p.steps, 0)
			return {
				outline: lines.slice(0, 30),
				more: Math.max(0, lines.length - 30),
				selected: p.selected ?? null,
				readOnly: p.readOnly?.notice.text ?? null,
				outcome: p.outcome ?? null,
			}
		},
	},
	choices: (_m: WorkflowCanvasModel, p: WorkflowCanvasProps) =>
		allSteps(p.steps).map((s) => ({ value: s.id, label: `${s.number ?? ""} ${s.title}`.trim() })),
	actions: {
		ClickedStep: {
			description: "Select a step by id to open its setup",
			check: (_m, p, message: { readonly step: string }) =>
				stepOf(p, message.step) === undefined ? `${message.step} isn't a step here.` : undefined,
		},
		ClickedAdd: {
			description: 'Add a step in a sequence ("root" or a path id) at an index',
			enabled: (_m, p) => canAdd(p),
			check: (_m, p, message: { readonly path: string; readonly index: number }) =>
				addProblem(p, message.path, message.index),
		},
		MovedStep: {
			description: 'Move a step within its sequence ("root" or a path id), from one index to another',
			enabled: (_m, p) =>
				canMove(p) && (hasMoveSource(p.steps.slice(rootOffset(p.steps))) || allPaths(p.steps).some((path) => hasMoveSource(path.steps))),
			check: (_m, p, message: { readonly path: string; readonly from: number; readonly to: number }) =>
				moveProblem(p, message.path, message.from, message.to),
		},
		ClickedRemove: {
			description: "Ask to remove a step by id (opens the confirmation)",
			enabled: (m, p) => m.confirming === null && editable(p) && p.can.includes("remove") && allSteps(p.steps).some(allowsRemoval),
			check: (_m, p, message: { readonly step: string }) =>
				canRemove(p, stepOf(p, message.step)) ? undefined : `${message.step} can't be removed.`,
		},
		ConfirmedRemove: {
			description: "Remove the step being confirmed. Name it as your target.",
			consequential: true,
			enabled: (m, p) => m.confirming !== null && canRemove(p, stepOf(p, m.confirming)),
			target: (m, p) => ({ step: m.confirming, title: m.confirming === null ? null : (stepOf(p, m.confirming)?.title ?? null) }),
		},
		ClickedEdit: { description: "Open the read-only workflow for editing", enabled: (_m, p) => p.readOnly !== undefined },
	},
})

/**
 * A workflow with paths can be wider than a narrow pane. The board opens on the main column, the
 * trigger in the middle, rather than on the left edge of the widest branch.
 */
const CenterBoard = Mount.make("WorkflowCanvas.CenterBoard", {}, (node: HTMLElement) =>
	Effect.sync(() => {
		const overflow = node.scrollWidth - node.clientWidth
		if (overflow > 0) node.scrollLeft = overflow / 2
	}).pipe(Effect.as(Component.noop)),
)

const styles = stylex.create({
	wrap: { display: "flex", flexDirection: "column", gap: space.md, minWidth: 0, color: color.fg, fontSize: font.base },
	// the board: a dotted surface that scrolls both ways when a workflow is wider than the pane
	board: {
		overflow: "auto",
		paddingBlock: space.xxl,
		paddingInline: space.xl,
		borderRadius: radius.lg,
		backgroundColor: color.app,
		backgroundImage: `radial-gradient(${color.line} 1px, transparent 1px)`,
		backgroundSize: "16px 16px",
	},
	column: { display: "flex", flexDirection: "column", alignItems: "center", minWidth: "max-content" },
	list: { display: "flex", flexDirection: "column", alignItems: "center", margin: 0, padding: 0, listStyle: "none" },
	item: { display: "flex", flexDirection: "column", alignItems: "center" },
	moving: { opacity: 0.55 },
	// where a dragged step would land
	dropBefore: { boxShadow: `0 -3px 0 ${color.accent}` },
	dropAfter: { boxShadow: `0 3px 0 ${color.accent}` },
	card: {
		position: "relative",
		boxSizing: "border-box",
		display: "grid",
		gridTemplateColumns: "auto 1fr auto",
		alignItems: "center",
		columnGap: space.md,
		width: 300,
		minHeight: 60,
		paddingBlock: space.lg,
		paddingInline: space.lg,
		borderRadius: radius.lg,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: { default: color.line, ":hover": color.lineStrong },
		backgroundColor: color.overlay,
		boxShadow: { default: shadow.sm, ":hover": shadow.md },
		transitionProperty: "border-color, box-shadow",
		transitionDuration: motion.fast,
		transitionTimingFunction: motion.ease,
	},
	cardSelected: {
		borderColor: { default: color.fg, ":hover": color.fg },
		boxShadow: { default: `0 0 0 3px color-mix(in srgb, ${color.fg} 8%, transparent), ${shadow.md}`, ":hover": `0 0 0 3px color-mix(in srgb, ${color.fg} 8%, transparent), ${shadow.md}` },
	},
	// status reads from the badge in the card; the card itself stays neutral
	cardAttention: {},
	cardError: {},
	// the step's button covers the card, so the whole card selects it; the handle and remove sit above
	select: {
		display: "flex",
		flexDirection: "column",
		alignItems: "flex-start",
		gap: space.xxs,
		minWidth: 0,
		padding: 0,
		borderWidth: 0,
		backgroundColor: "transparent",
		color: "inherit",
		font: "inherit",
		textAlign: "start",
		cursor: "pointer",
		outline: { default: "none", ":focus": "2px solid transparent" },
		"::after": { content: '""', position: "absolute", inset: 0, borderRadius: radius.lg },
		":focus-visible::after": { outline: `2px solid ${color.focusRing}`, outlineOffset: 2 },
	},
	kind: { fontSize: font.xs, color: color.muted, fontWeight: 500 },
	title: { fontSize: font.base, fontWeight: 600, letterSpacing: "-0.01em", overflowWrap: "anywhere" },
	meta: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.xs, marginTop: space.xxs },
	statusText: { fontSize: font.xs, color: color.muted },
	tools: { position: "relative", display: "flex", alignItems: "center", gap: space.xxs },
	handle: {
		display: "inline-flex",
		alignItems: "center",
		justifyContent: "center",
		width: 28,
		height: 28,
		padding: 0,
		borderWidth: 0,
		borderRadius: radius.md,
		backgroundColor: { default: "transparent", ":hover": color.hover },
		color: { default: color.faint, ":hover": color.fg },
		transitionProperty: "background-color, color",
		transitionDuration: motion.fast,
		transitionTimingFunction: motion.ease,
		cursor: { default: "grab", ":disabled": "default" },
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	handleMoving: { backgroundColor: color.accent, color: color.accentFg },
	// the line between steps, with the add button on it
	connector: {
		position: "relative",
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		width: 1,
		height: 40,
		backgroundColor: color.lineStrong,
	},
	connectorEnd: { height: 18 },
	add: {
		position: "absolute",
		display: "inline-flex",
		alignItems: "center",
		justifyContent: "center",
		width: 22,
		height: 22,
		padding: 0,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: radius.full,
		backgroundColor: { default: color.overlay, ":hover": color.accent },
		color: { default: color.muted, ":hover": color.accentFg },
		boxShadow: shadow.sm,
		transitionProperty: "background-color, color",
		transitionDuration: motion.fast,
		transitionTimingFunction: motion.ease,
		fontSize: font.base,
		lineHeight: 1,
		cursor: { default: "pointer", ":disabled": "not-allowed" },
		opacity: { default: 1, ":disabled": 0.5 },
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: 2,
	},
	// paths: side by side under a bar that joins them
	branches: { display: "flex", alignItems: "flex-start" },
	branch: {
		position: "relative",
		display: "flex",
		flexDirection: "column",
		alignItems: "center",
		paddingInline: space.lg,
		paddingTop: 18,
		"::before": {
			content: '""',
			position: "absolute",
			top: 0,
			insetInline: 0,
			height: 1,
			backgroundColor: color.lineStrong,
		},
		"::after": {
			content: '""',
			position: "absolute",
			top: 0,
			left: "calc(50% - 0.5px)",
			width: 1,
			height: 18,
			backgroundColor: color.lineStrong,
		},
	},
	// the bar starts and ends at the outer branches' centers
	branchFirst: { "::before": { insetInlineStart: "50%" } },
	branchLast: { "::before": { insetInlineEnd: "50%" } },
	branchOnly: { "::before": { display: "none" } },
	pathLabel: {
		marginBottom: space.sm,
		paddingInline: space.md,
		display: "inline-flex",
		alignItems: "center",
		height: 20,
		borderRadius: radius.full,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.overlay,
		fontSize: font.xs,
		fontWeight: 500,
		color: color.muted,
		whiteSpace: "nowrap",
	},
	emptyPath: { margin: 0, marginBottom: space.sm, fontSize: font.xs, color: color.faint },
	sr: {
		position: "absolute",
		width: 1,
		height: 1,
		margin: -1,
		overflow: "hidden",
		clipPath: "inset(50%)",
		whiteSpace: "nowrap",
	},
	editBar: { display: "flex", alignItems: "center", gap: space.md, flexWrap: "wrap" },
	grow: { flexGrow: 1, minWidth: 0 },
})

/**
 * A workflow on a board. Put it beside the step setup (K-MAPPER) and open the selected step there.
 *
 *   WorkflowCanvas(h, { props: { id, label: "Lead to CRM", steps, selected, can: ["add", "move", "remove"] },
 *     onEmit: { RequestedSelect: ..., RequestedAdd: ..., RequestedMove: ..., RequestedRemove: ..., RequestedEdit: ... } })
 */
export const WorkflowCanvas = Html.component({
	name: "WorkflowCanvas",
	props: WorkflowCanvasProps,
	model: WorkflowCanvasModel,
	message: WorkflowCanvasMessage,
	events: WorkflowCanvasEvents,
	restore: (model) => ({ ...model, tip: null }),
}).make({
	init: () => ({ confirming: null, tip: null }),
	subscriptions: ($) => [WorkflowCanvasAgent($)],
	update: {
		ClickedStep: ($, { step }) =>
			stepOf($.props, step) === undefined ? $.model : $.emit(WorkflowCanvasEvents.RequestedSelect({ step })),
		ClickedAdd: ($, { path, index }) =>
			canAdd($.props) && addProblem($.props, path, index) === undefined
				? $.emit(WorkflowCanvasEvents.RequestedAdd({ path, index }))
				: $.model,
		MovedStep: ($, { path, from, to }) =>
			canMove($.props) && moveProblem($.props, path, from, to) === undefined
				? $.emit(WorkflowCanvasEvents.RequestedMove({ path, from, to }))
				: $.model,
		ClickedRemove: ($, { step }) => (canRemove($.props, stepOf($.props, step)) ? $.evolve({ confirming: step }) : $.model),
		ConfirmedRemove: ($) => {
			const step = $.model.confirming
			return step !== null && canRemove($.props, stepOf($.props, step))
				? $.evolve({ confirming: null }).emit(WorkflowCanvasEvents.RequestedRemove({ step }))
				: $.evolve({ confirming: null })
		},
		ClickedCancelRemove: ($) => $.evolve({ confirming: null }),
		ClickedEdit: ($) => ($.props.readOnly === undefined ? $.model : $.emit(WorkflowCanvasEvents.RequestedEdit())),
		RequestedOpenHandleTip: ($, { step }) => $.evolve({ tip: step }),
		RequestedCloseHandleTip: ($, { step }) => ($.model.tip === step ? $.evolve({ tip: null }) : $.model),
	},
	view: (h, model) => {
		const p = h.props
		if (p.status === "loading") return Skeleton(h, { label: `Loading ${p.label.toLowerCase()}`, shape: "block" })
		const adding = canAdd(p)
		const fullText = p.maxSteps === undefined ? undefined : `A workflow can have at most ${p.maxSteps} steps.`
		const confirming = model.confirming === null ? undefined : stepOf(p, model.confirming)
		const confirmationAllowed = canRemove(p, confirming)
		const name = (s: CanvasStep) => `${s.number === undefined ? "" : `${s.number}. `}${s.title}`

		const addButton = (path: string, index: number, after: string, end: boolean, plain = false) =>
			h.div.attrs(sx(styles.connector, end && styles.connectorEnd)).children(
				!plain && p.can.includes("add") &&
					p.readOnly === undefined &&
					h.button
						.attrs({
							type: "button",
							"aria-label": `Add a step after ${after}`,
							title: `Add a step after ${after}`,
							...sx(styles.add),
						})
						.disabled(!adding)
						.on("click", WorkflowCanvasMessage.ClickedAdd({ path, index }))
						.children(h.span.attrs({ "aria-hidden": "true" }).children("+")),
			)

		const card = (s: CanvasStep, handle: View.Content<typeof WorkflowCanvasMessage.Type> | false) => {
			const label = `${kindWords[s.kind]} ${name(s)}${s.status === undefined ? "" : `, ${statusWords[s.status]}`}`
			// Descendants such as images can start a native drag even on a non-draggable row.
			const surface =
				!stepAllows(s, "move")
					? h.div.on("dragstart", () => undefined, blockedDrag)
					: h.div
			return surface
				.attrs(
					sx(
						styles.card,
						s.status === "attention" && styles.cardAttention,
						(s.status === "error" || s.status === "failed" || s.status === "refused") && styles.cardError,
						p.selected === s.id && styles.cardSelected,
					),
				)
				.children(
					AgentAvatar(h, { id: s.app ?? s.kind, name: s.app ?? kindWords[s.kind], picture: s.picture }, "md"),
					h.button
						.attrs({
							type: "button",
							"aria-label": label,
							"aria-pressed": p.selected === s.id ? "true" : "false",
							...sx(styles.select),
						})
						.on("click", WorkflowCanvasMessage.ClickedStep({ step: s.id }))
						.children(
							h.span
								.attrs(sx(styles.kind))
								.children(`${s.number === undefined ? "" : `${s.number}. `}${kindWords[s.kind]}${s.app === undefined || s.app === kindWords[s.kind] ? "" : ` · ${s.app}`}`),
							h.span.attrs(sx(styles.title)).children(s.title),
							(s.status !== undefined || s.badge !== undefined) &&
								h.span
									.attrs(sx(styles.meta))
									.children(
										s.status !== undefined &&
											s.status !== "ready" &&
											StatusBadge(h, { tone: statusTone[s.status], label: statusWords[s.status] }),
										s.statusText !== undefined && h.span.attrs(sx(styles.statusText)).children(s.statusText),
										s.badge !== undefined && StatusBadge(h, s.badge),
									),
						),
					h.span.attrs(sx(styles.tools)).children(
						handle,
						allowsRemoval(s) &&
							p.can.includes("remove") &&
							p.readOnly === undefined &&
							h.button
								.attrs({ type: "button", "aria-label": `Remove ${name(s)}`, title: "Remove", ...sx(styles.handle) })
								.disabled(!canRemove(p, s))
								.on("click", WorkflowCanvasMessage.ClickedRemove({ step: s.id }))
								.children(h.span.attrs({ "aria-hidden": "true" }).children("×")),
					),
				)
		}

		// One sequence: the steps after `offset` are sortable; each is followed by its connector and "+".
		const seq = (path: string, steps: ReadonlyArray<CanvasStep>, offset: number): View.Content<typeof WorkflowCanvasMessage.Type> => {
			const sortableSteps = steps.slice(offset)
			const branches = (s: CanvasStep) =>
				(s.paths ?? []).length > 0 &&
				h.div.attrs(sx(styles.branches)).children(
					...(s.paths ?? []).map((branch, i, all) =>
						h.div
							.key(branch.id)
							.attrs(
								sx(
									styles.branch,
									all.length === 1 && styles.branchOnly,
									all.length > 1 && i === 0 && styles.branchFirst,
									all.length > 1 && i === all.length - 1 && styles.branchLast,
								),
							)
							.children(
								h.span.attrs(sx(styles.pathLabel)).children(branch.label),
								branch.steps.length === 0 && h.p.attrs(sx(styles.emptyPath)).children("No steps yet"),
								branch.steps.length === 0 && addButton(branch.id, 0, branch.label, true),
								branch.steps.length > 0 && seq(branch.id, branch.steps, 0),
							),
					),
				)
			return h.div.attrs(sx(styles.column)).children(
				...steps.slice(0, offset).map((s, i) =>
					h.div
						.key(s.id)
						.attrs(sx(styles.item))
						.children(card(s, false), addButton(path, i + 1, name(s), false, (s.paths ?? []).length > 0), branches(s)),
				),
				sortableSteps.length > 0 &&
					SortableList(h, {
						key: path,
						props: { items: sortableSteps.map((s) => s.id), disabled: !canMove(p) || !hasMoveSource(sortableSteps) },
						onEmit: ({ from, to }) => WorkflowCanvasMessage.MovedStep({ path, from: from + offset, to: to + offset }),
						view: (sortable) => {
							const moving = sortable.moving
							const announce = sortable.announcement
							const announced = announce === undefined ? undefined : sortableSteps.find((s) => s.id === announce.id)
							return h.div.children(
								sortable.list(h.ol.attrs({ "aria-label": path === ROOT ? `Steps of ${p.label}` : "Steps" })).attrs(sx(styles.list)).children(
									...sortableSteps.map((s, i) => {
										const item = sortable.item({ element: h.li, id: s.id })
										// A locked row can still be a drop target for a sibling.
										const row = !stepAllows(s, "move") ? item.attr("draggable", "false") : item
										return row
											.attrs(
												sx(
													styles.item,
													moving?.id === s.id && styles.moving,
													moving !== undefined && moving.id !== s.id && moving.to === i && (moving.to < moving.from ? styles.dropBefore : styles.dropAfter),
												),
											)
											.children(
												card(
													s,
													stepAllows(s, "move") &&
														p.can.includes("move") &&
														p.readOnly === undefined &&
														Tip(h, {
															key: s.id,
															open: model.tip === s.id && moving === undefined,
															text: "Drag, or press to move with the arrow keys",
															onRequestedOpen: WorkflowCanvasMessage.RequestedOpenHandleTip({ step: s.id }),
															onRequestedClose: WorkflowCanvasMessage.RequestedCloseHandleTip({ step: s.id }),
															trigger: (tooltip) =>
														tooltip.trigger(sortable
															.handle({ element: h.button, id: s.id }))
															.attrs({
																"aria-label": `Move ${name(s)}`,
																...sx(styles.handle, moving?.id === s.id && styles.handleMoving),
															})
															.children(
																h.svg
																	.attrs({ width: "10", height: "14", viewBox: "0 0 10 14", "aria-hidden": "true" })
																	.children(
																		...[2, 7, 12].flatMap((y) => [
																			h.circle.attrs({ cx: "3", cy: String(y), r: "1.2", fill: "currentColor" }),
																			h.circle.attrs({ cx: "7", cy: String(y), r: "1.2", fill: "currentColor" }),
																		]),
																	),
															),
														}),
												),
												addButton(path, offset + i + 1, name(s), i === sortableSteps.length - 1 && (s.paths ?? []).length === 0, (s.paths ?? []).length > 0),
												branches(s),
											)
									}),
								),
								sortable.status(h.div.attrs(sx(styles.sr))).children(
									announce === undefined || announced === undefined
										? ""
										: announce._tag === "PickedUp"
											? `Picked up ${name(announced)}, position ${announce.position + offset} of ${announce.count + offset}. Use the arrow keys to move it, press the handle again to drop, Escape to cancel.`
											: announce._tag === "Moved"
												? `${name(announced)}, position ${announce.position + offset} of ${announce.count + offset}.`
												: announce._tag === "Dropped"
													? `Dropped ${name(announced)} at position ${announce.position + offset} of ${announce.count + offset}.`
													: `Move cancelled. ${name(announced)} stays at position ${announce.position + offset}.`,
								),
							)
						},
					}),
			)
		}

		return h.section.attrs({ "aria-label": p.label, ...sx(styles.wrap) }).children(
			p.readOnly !== undefined &&
				h.div.key("readonly").attrs(sx(styles.editBar)).children(
					h.div.attrs(sx(styles.grow)).children(NoticeView(h, p.readOnly.notice)),
					p.readOnly.editLabel !== undefined &&
						Button(h, { size: "sm", tone: "primary" }).on("click", WorkflowCanvasMessage.ClickedEdit()).children(p.readOnly.editLabel),
				),
			refusalOf(p.outcome) !== null && h.div.key("refusal").children(NoticeView(h, { tone: "danger", text: refusalOf(p.outcome) ?? "" })),
			full(p) && p.readOnly === undefined && h.div.key("full").children(NoticeView(h, { tone: "neutral", text: fullText ?? "" })),
			h.div.key("board").attrs(sx(styles.board)).onMount(CenterBoard({})).children(
				p.steps.length === 0
					? h.div.attrs(sx(styles.column)).children(
							Button(h, { tone: "primary" })
								.disabled(!adding)
								.on("click", WorkflowCanvasMessage.ClickedAdd({ path: ROOT, index: 0 }))
								.children("Choose a trigger"),
						)
					: seq(ROOT, p.steps, rootOffset(p.steps)),
			),
			ConfirmDialog(h, {
				open: confirming !== undefined,
				title: `Remove ${confirming === undefined ? "this step" : `“${name(confirming)}”`}?`,
				description:
					confirming !== undefined && !stepAllows(confirming, "remove")
						? "This step can no longer be removed."
						: (confirming?.paths ?? []).length > 0
							? "Its paths and every step in them are removed too. Steps after it move up."
							: "Its setup is lost. Steps after it move up, and fields mapped from it need new values.",
				confirmLabel: "Remove",
				confirmDisabled: !confirmationAllowed,
				onCancel: WorkflowCanvasMessage.ClickedCancelRemove(),
				onConfirm: WorkflowCanvasMessage.ConfirmedRemove(),
			}),
		)
	},
})
