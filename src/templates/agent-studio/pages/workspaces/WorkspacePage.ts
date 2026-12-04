import { Command, Component, Mount, Router, Subscription, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema, Stream } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../../../agent/Agent.ts"
import { buttonStyle } from "../../../../Button.ts"
import { accepted, Outcome, pending, refused } from "../../../../domain/Outcome.ts"
import { BranchStrip } from "../../../../kit/BranchStrip.ts"
import { Checks, checksSummary } from "../../../../kit/Checks.ts"
import { Composer } from "../../../../kit/Composer.ts"
import { ConversationViewport } from "../../../../kit/ConversationViewport.ts"
import { DiffSide } from "../../../../kit/Diff.ts"
import { DiffReview } from "../../../../kit/DiffReview.ts"
import { DiffStat } from "../../../../kit/DiffStat.ts"
import { FileEditor, type FileNode, FileTree, Terminal } from "../../../../kit/Shell.ts"
import { Empty, Skeleton } from "../../../../kit/States.ts"
import { WorkspaceGlyph, statusWords } from "../../../../kit/WorkspaceList.ts"
import { sx } from "../../../../Sx.ts"
import { color, corner, density, font, motion, space, stroke } from "../../../../tokens.stylex.ts"
import { since } from "../../../shared/clock.ts"
import { TemplateIcon } from "../../../shared/Frame.ts"
import { TrackWidth } from "../../../shared/width.ts"
import { Conversation, itemDomId } from "../../components/Conversation.ts"
import { effortOptions, modelOptions, ModeSwitch, PillSelect } from "../../components/Pickers.ts"
import { clampSplit, SPLIT, SplitPane, splitForKey } from "../../components/SplitPane.ts"
import { BrowserPreview } from "../../components/BrowserPreview.ts"
import { changedFiles, diffSize, Effort, Mode, Model, running, statusOf, type Workspace } from "../../domain/Workspace.ts"
import { GetWorkspace } from "../../queries/GetWorkspace.ts"
import { homeHref, type Pane, StudioRoute, workspaceHref, workspaceRoute } from "../../routes.ts"
import { Workspaces, WorkspacesLive } from "../../services/Workspaces.ts"
import { direction, inlineKey } from "../../../../Direction.ts"

// `/w/:id`: one workspace. The conversation with its agent on the start side, and a pane beside it:
// the changes to review and comment on, the CI checks, the terminal, the dev server's page and the
// worktree's files. Above the composer the branch strip carries the ship loop: Create PR, the
// checks, Auto-merge, conflicts with the base, and Merge. On a narrow screen the pane takes the
// whole screen, from its own link, and Back returns to the conversation.

/** Everything a person can ask of a workspace, as one Command's argument. */
export const WorkspaceAction = Schema.Union([
	Schema.TaggedStruct("Send", { text: Schema.String, mode: Mode, model: Model, effort: Effort }),
	Schema.TaggedStruct("Stop", {}),
	Schema.TaggedStruct("AnswerGate", { approve: Schema.Boolean }),
	Schema.TaggedStruct("AddComment", { path: Schema.String, side: DiffSide, line: Schema.Number, body: Schema.String }),
	Schema.TaggedStruct("DeleteComment", { comment: Schema.String }),
	Schema.TaggedStruct("SendReview", {}),
	Schema.TaggedStruct("CreatePullRequest", {}),
	Schema.TaggedStruct("RerunCheck", { check: Schema.String }),
	Schema.TaggedStruct("FixChecks", {}),
	Schema.TaggedStruct("SetAutoFix", { on: Schema.Boolean }),
	Schema.TaggedStruct("SetAutoMerge", { on: Schema.Boolean }),
	Schema.TaggedStruct("Merge", {}),
	Schema.TaggedStruct("UpdateBranch", {}),
	Schema.TaggedStruct("Archive", { archived: Schema.Boolean }),
])
export type WorkspaceAction = typeof WorkspaceAction.Type

/** The request an action's outcome is filed under: one per kind, and one per check for a re-run. */
const requestOf = (action: WorkspaceAction) => (action._tag === "RerunCheck" ? `rerun:${action.check}` : action._tag === "SetAutoFix" ? "auto-fix" : action._tag === "SetAutoMerge" ? "auto-merge" : action._tag)

export const WorkspacePageMessage = UiSchema.TaggedEnum({
	MeasuredWidth: { wide: Schema.Boolean },
	SawUnread: {},
	ClickedAction: { action: WorkspaceAction },
	SucceededApplyAction: { request: Schema.String },
	FailedApplyAction: { request: Schema.String, reason: Schema.String },
	SentComposer: { text: Schema.String },
	RequestedStopComposer: {},
	PickedMode: { mode: Mode },
	PickedModel: { model: Schema.String },
	PickedEffort: { effort: Schema.String },
	AnsweredGate: { approve: Schema.Boolean },
	OpenedTurnFile: { path: Schema.String },
	ReviewedTurn: {},
	ToggledChecks: { open: Schema.Boolean },
	ClickedClosePane: {},
	DraggedSplit: { width: Schema.Number, done: Schema.Boolean },
	PressedSplitKey: { key: Schema.String },
	RequestedLayoutReview: { layout: Schema.Literals(["unified", "split"]) },
	RequestedAddCommentReview: { path: Schema.String, side: DiffSide, line: Schema.Number, body: Schema.String },
	RequestedDeleteCommentReview: { comment: Schema.String },
	RequestedSendReview: {},
	RequestedRerunChecks: { check: Schema.String },
	RequestedAutoFixChecks: { on: Schema.Boolean },
	RequestedAutoMergeChecks: { on: Schema.Boolean },
	RequestedOpenFileTree: { path: Schema.String },
	DismissedError: {},
	/** an agent opens a pane: changes, checks, terminal, browser or files */
	RequestedPane: { pane: Schema.Literals(["changes", "checks", "terminal", "browser", "files"]) },
})
type WorkspacePageMessage = typeof WorkspacePageMessage.Type

export class ApplyWorkspaceAction extends Command.Service<ApplyWorkspaceAction>()("agent-studio/ApplyWorkspaceAction", {
	args: { id: Schema.String, action: WorkspaceAction },
	success: WorkspacePageMessage,
	mode: "queue",
}) {
	static readonly layer = this.toLayer(Workspaces.useSync((ws) => ({ id, action }) => {
		const run = (): Effect.Effect<unknown, { readonly _tag: string; readonly reason?: string }> => {
			switch (action._tag) {
				case "Send": return ws.send({ id, text: action.text, mode: action.mode, model: action.model, effort: action.effort })
				case "Stop": return ws.stop(id)
				case "AnswerGate": return ws.answerGate({ id, approve: action.approve })
				case "AddComment": return ws.addComment({ id, path: action.path, side: action.side, line: action.line, body: action.body })
				case "DeleteComment": return ws.deleteComment({ id, comment: action.comment })
				case "SendReview": return ws.sendReview(id)
				case "CreatePullRequest": return ws.createPullRequest(id)
				case "RerunCheck": return ws.rerunCheck({ id, check: action.check })
				case "FixChecks": return ws.fixChecks(id)
				case "SetAutoFix": return ws.setAutoFix({ id, on: action.on })
				case "SetAutoMerge": return ws.setAutoMerge({ id, on: action.on })
				case "Merge": return ws.merge(id)
				case "UpdateBranch": return ws.updateBranch(id)
				case "Archive": return ws.archive({ id, archived: action.archived })
			}
		}
		const request = requestOf(action)
		return run().pipe(Effect.match({
			onSuccess: () => WorkspacePageMessage.SucceededApplyAction({ request }),
			onFailure: (error) => WorkspacePageMessage.FailedApplyAction({ request, reason: error._tag === "WorkspaceNotFound" ? "This workspace no longer exists." : (error.reason ?? "That didn’t work.") }),
		}))
	}))
}

/** Marks the workspace read; silent, since the list shows it. */
export class MarkRead extends Command.Service<MarkRead>()("agent-studio/MarkRead", { args: { id: Schema.String } }) {
	static readonly layer = this.toLayer(Workspaces.useSync((ws) => ({ id }) => ws.markRead(id)))
}

const WorkspacePageProps = Schema.Struct({ id: Schema.String, pane: Schema.optional(Schema.Literals(["changes", "checks", "terminal", "browser", "files"])), now: Schema.String, timeZone: Schema.String })
type WorkspacePageProps = typeof WorkspacePageProps.Type

const WorkspacePageModel = Schema.Struct({
	wide: Schema.Boolean,
	mode: Schema.NullOr(Mode),
	model: Schema.NullOr(Model),
	effort: Schema.NullOr(Effort),
	layout: Schema.Literals(["unified", "split"]),
	split: Schema.Number,
	checksOpen: Schema.Boolean,
	paneHidden: Schema.Boolean,
	file: Schema.NullOr(Schema.String),
	outcomes: Schema.Record(Schema.String, Outcome),
	error: Schema.NullOr(Schema.String),
})
type WorkspacePageModel = typeof WorkspacePageModel.Type

const workspaceOf = (result: AsyncResult.AsyncResult<Workspace, unknown>) => (AsyncResult.isSuccess(result) ? result.value : undefined)

/** The pane beside the conversation on a wide screen, or null when it's closed. */
const paneOf = (model: WorkspacePageModel, props: WorkspacePageProps): Pane | null =>
	props.pane ?? (model.wide && !model.paneHidden ? "changes" : null)

const WorkspaceAgent = Agent.contract({
	component: "WorkspacePage",
	message: WorkspacePageMessage,
	id: (props: WorkspacePageProps) => `agent-studio-workspace:${props.id}`,
	label: (_model: WorkspacePageModel, props) => `Workspace ${props.id}`,
	snapshot: {
		schema: Schema.Struct({ pane: Schema.NullOr(Schema.String), mode: Schema.NullOr(Schema.String) }),
		from: (model, props) => ({ pane: paneOf(model, props), mode: model.mode }),
	},
	actions: {
		RequestedPane: { description: "Show a pane beside the conversation: changes, checks, terminal, browser or files" },
		SentComposer: { description: "Send the agent a message; it queues while the agent works" },
		PickedMode: { description: "Code (the agent edits files) or Ask (it reads and answers)" },
		RequestedStopComposer: { description: "Stop the agent where it is" },
		ClickedAction: {
			description: "Ask for a step of the ship loop: CreatePullRequest, Merge, UpdateBranch, FixChecks, SendReview, SetAutoMerge, Archive",
			consequential: (_model, _props, m: { readonly action: WorkspaceAction }) => m.action._tag === "Merge" || m.action._tag === "SetAutoMerge" || m.action._tag === "Archive",
			targetOf: (_model, props, m: { readonly action: WorkspaceAction }) => ({ workspace: props.id, action: m.action._tag }),
		},
	},
})

const narrowQuery = "@container (max-width: 1099px)"

const styles = stylex.create({
	page: { containerType: "inline-size", display: "flex", flexDirection: "column", flexGrow: 1, minWidth: 0, minHeight: 0 },
	measure: { display: "flex", flexDirection: "column", flexGrow: 1, minWidth: 0, minHeight: 0 },
	header: {
		display: "flex",
		flexWrap: { default: "nowrap", "@container (max-width: 480px)": "wrap" },
		rowGap: space.xs,
		alignItems: "center",
		gap: space.md,
		flexShrink: 0,
		minBlockSize: density.header,
		paddingInline: { default: space.xl, "@container (max-width: 640px)": space.lg },
		paddingBlock: space.sm,
		borderBottomWidth: stroke.hairline,
		borderBottomStyle: "solid",
		borderBottomColor: color.line,
	},
	back: {
		display: { default: "none", "@container (max-width: 700px)": "grid" },
		placeItems: "center",
		flexShrink: 0,
		inlineSize: 36,
		blockSize: 36,
		marginInlineStart: `calc(-1 * ${space.sm})`,
		borderRadius: corner.control,
		color: color.muted,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	titleBox: { display: "flex", flexDirection: "column", flexGrow: 1, flexBasis: 0, minWidth: 0 },
	title: { margin: 0, fontSize: font.base, fontWeight: 600, lineHeight: 1.3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	meta: { display: "flex", alignItems: "center", gap: space.sm, minWidth: 0, fontSize: font.xs, color: color.faint, whiteSpace: "nowrap" },
	metaBranch: { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", fontFamily: font.mono },
	hideSmall: { display: { default: "inline", "@container (max-width: 560px)": "none" } },
	status: { display: "inline-flex", alignItems: "center", gap: space.xs, flexShrink: 0, fontSize: font.xs, fontWeight: 500, color: color.muted },
	actions: { display: "flex", alignItems: "center", gap: space.xs, flexShrink: 0 },
	paneLinks: { display: { default: "none", [narrowQuery]: "flex" }, gap: space.xs, flexShrink: 0, overflowX: "auto", order: { default: 0, "@container (max-width: 480px)": 3 }, inlineSize: { default: "auto", "@container (max-width: 480px)": "100%" }, marginInlineStart: { default: 0, "@container (max-width: 480px)": `calc(-1 * ${space.md})` } },
	paneLink: {
		display: "inline-flex",
		alignItems: "center",
		gap: space.xs,
		minBlockSize: density.control,
		paddingInline: space.md,
		borderRadius: corner.control,
		color: color.muted,
		backgroundColor: { default: "transparent", "@media (hover: hover) and (pointer: fine)": { default: "transparent", ":hover": color.hover } },
		fontSize: font.sm,
		fontWeight: 500,
		textDecoration: "none",
		whiteSpace: "nowrap",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	paneLinkLabel: { display: "inline" },
	error: {
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		gap: space.md,
		flexShrink: 0,
		paddingInline: space.xl,
		paddingBlock: space.sm,
		color: color.danger,
		fontSize: font.sm,
		backgroundColor: `color-mix(in srgb, ${color.danger} 8%, ${color.panel})`,
		borderBottomWidth: stroke.hairline,
		borderBottomStyle: "solid",
		borderBottomColor: color.line,
	},
	body: { display: "flex", flexGrow: 1, minHeight: 0, minWidth: 0 },
	session: { display: "flex", flexDirection: "column", flexGrow: 1, minHeight: 0, minWidth: 0 },
	viewport: { display: "grid", gridTemplateRows: "minmax(0, 1fr)", flexGrow: 1, minHeight: 0, minWidth: 0 },
	scroll: { paddingInline: { default: space.xl, "@container (max-width: 640px)": space.lg }, paddingBlock: space.xl },
	dock: { display: "flex", flexDirection: "column", gap: space.sm, flexShrink: 0, maxInlineSize: 760 + 32, inlineSize: "100%", marginInline: "auto", paddingInline: { default: space.xl, "@container (max-width: 640px)": space.md }, paddingBlockEnd: { default: space.lg, "@container (max-width: 640px)": space.md } },
	queued: { display: "flex", flexWrap: "wrap", gap: space.xs, margin: 0, padding: 0, listStyle: "none" },
	queuedItem: { maxInlineSize: "100%", paddingInline: space.md, paddingBlock: space.xs, borderRadius: corner.control, borderWidth: stroke.hairline, borderStyle: "dashed", borderColor: color.lineStrong, fontSize: font.sm, color: color.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	tools: { display: "flex", alignItems: "center", gap: space.xs, flexWrap: "wrap", minWidth: 0 },
	pane: { display: "flex", flexDirection: "column", flexGrow: 1, minHeight: 0, minWidth: 0, backgroundColor: color.panel },
	tabs: {
		display: "flex",
		alignItems: "center",
		gap: space.xxs,
		flexShrink: 0,
		minBlockSize: `calc(${density.control} + 12px)`,
		paddingInline: space.md,
		overflowX: "auto",
		borderBottomWidth: stroke.hairline,
		borderBottomStyle: "solid",
		borderBottomColor: color.line,
	},
	tab: {
		display: "inline-flex",
		alignItems: "center",
		gap: space.sm,
		flexShrink: 0,
		minBlockSize: `calc(${density.control} - 2px)`,
		paddingInline: space.md,
		borderRadius: corner.control,
		color: { default: color.muted, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.fg } },
		fontSize: font.sm,
		fontWeight: 500,
		textDecoration: "none",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		transitionProperty: "background-color, color",
		transitionDuration: motion.fast,
	},
	tabOn: { color: color.fg, backgroundColor: color.selected },
	badge: { minInlineSize: 18, paddingInline: 5, borderRadius: corner.pill, backgroundColor: color.raised, fontSize: font.xs, fontVariantNumeric: "tabular-nums", textAlign: "center", color: color.muted },
	badgeBad: { backgroundColor: `color-mix(in srgb, ${color.danger} 14%, transparent)`, color: color.danger },
	close: { marginInlineStart: "auto", flexShrink: 0 },
	paneBody: { display: "flex", flexDirection: "column", gap: space.md, flexGrow: 1, minHeight: 0, overflow: "auto", overscrollBehavior: "contain", padding: space.lg },
	flush: { padding: 0 },
	files: { display: "grid", gridTemplateColumns: { default: "14rem minmax(0, 1fr)", "@container (max-width: 640px)": "minmax(0, 1fr)" }, flexGrow: 1, minHeight: 0 },
	tree: { minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", padding: space.sm, borderInlineEndWidth: stroke.hairline, borderInlineEndStyle: "solid", borderInlineEndColor: color.line, display: { default: "block", "@container (max-width: 640px)": "none" } },
	editor: { minWidth: 0, minHeight: 0, overflow: "auto", overscrollBehavior: "contain", padding: space.md },
	pr: { display: "flex", alignItems: "center", gap: space.md, flexWrap: "wrap" },
	prTitle: { margin: 0, flexGrow: 1, minWidth: 0, fontSize: font.base, fontWeight: 600 },
	prNumber: { color: color.faint, fontWeight: 400, fontVariantNumeric: "tabular-nums" },
	loading: { padding: space.xl },
	hint: { margin: 0, fontSize: font.sm, color: color.muted },
	blocked: { opacity: 0.55, cursor: "not-allowed" },
	notice: { color: color.fg, backgroundColor: `color-mix(in srgb, ${color.info} 8%, ${color.panel})` },
	prLink: { display: { default: "inline-flex", "@container (max-width: 520px)": "none" } },
})

const fileTree = (w: Workspace): ReadonlyArray<FileNode> => {
	interface Dir { readonly dirs: Map<string, Dir>; readonly files: Array<FileNode> }
	const root: Dir = { dirs: new Map(), files: [] }
	for (const f of w.files) {
		const parts = f.path.split("/")
		let dir = root
		for (const part of parts.slice(0, -1)) {
			const next = dir.dirs.get(part) ?? { dirs: new Map(), files: [] }
			dir.dirs.set(part, next)
			dir = next
		}
		const status = f.before === null ? "added" as const : f.before !== f.after ? "modified" as const : undefined
		dir.files.push({ path: f.path, name: parts.at(-1) ?? f.path, kind: "file", ...(status === undefined ? {} : { status }) })
	}
	const nodes = (dir: Dir, prefix: string): ReadonlyArray<FileNode> => [
		...[...dir.dirs.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([name, child]): FileNode => ({ path: `${prefix}${name}`, name, kind: "dir", children: nodes(child, `${prefix}${name}/`) })),
		...dir.files.sort((a, b) => a.name.localeCompare(b.name)),
	]
	return nodes(root, "")
}

const push = (route: StudioRoute) => Router.push(StudioRoute, route).pipe(Command.asNoop)

/** Sends a message once when the workspace shows unread while it's open, so it reads as read. */
const watchUnread = (id: string, unread: boolean) =>
	Subscription.make("agent-studio-unread", [id, unread], () => (unread ? Stream.make(WorkspacePageMessage.SawUnread()) : Stream.empty))

export const WorkspacePageNoDeps = Html.component({
	name: "WorkspacePage",
	props: WorkspacePageProps,
	model: WorkspacePageModel,
	message: WorkspacePageMessage,
	reads: { direction },
	queries: { workspace: { query: GetWorkspace, args: ({ props }) => ({ id: props.id }) } },
	restore: (model) => ({ ...model, outcomes: {}, error: null, checksOpen: false }),
}).make({
	init: () => ({ wide: true, mode: null, model: null, effort: null, layout: "unified" as const, split: 520, checksOpen: false, paneHidden: false, file: null, outcomes: {}, error: null }),
	subscriptions: ($) => [WorkspaceAgent($), watchUnread($.props.id, workspaceOf($.queries.workspace)?.unread === true)],
	update: {
		MeasuredWidth: ($, { wide }) => $.evolve({ wide }),
		SawUnread: ($) => $.run(MarkRead.make({ id: $.props.id })),
		ClickedAction: ($, { action }) => {
			const request = requestOf(action)
			if ($.model.outcomes[request]?._tag === "Pending") return $.model
			return $.evolve({ outcomes: (o) => ({ ...o, [request]: pending(request) }), error: null, checksOpen: action._tag === "Merge" ? false : $.model.checksOpen })
				.run(ApplyWorkspaceAction.make({ id: $.props.id, action }))
		},
		SucceededApplyAction: ($, { request }) => $.evolve({ outcomes: (o) => ({ ...o, [request]: accepted(request) }) }),
		FailedApplyAction: ($, { request, reason }) => $.evolve({ outcomes: (o) => ({ ...o, [request]: refused(request, reason) }), error: reason }),
		SentComposer: ($, { text }) => {
			const w = workspaceOf($.queries.workspace)
			if (w === undefined) return $.model
			const action: WorkspaceAction = { _tag: "Send", text, mode: $.model.mode ?? w.turns.at(-1)?.mode ?? "code", model: $.model.model ?? w.model, effort: $.model.effort ?? w.effort }
			return $.evolve({ outcomes: (o) => ({ ...o, Send: pending("Send") }), error: null }).run(ApplyWorkspaceAction.make({ id: $.props.id, action }))
		},
		RequestedStopComposer: ($) => $.evolve({ outcomes: (o) => ({ ...o, Stop: pending("Stop") }) }).run(ApplyWorkspaceAction.make({ id: $.props.id, action: { _tag: "Stop" } })),
		PickedMode: ($, { mode }) => $.evolve({ mode }),
		PickedModel: ($, { model }) => (Schema.is(Model)(model) ? $.evolve({ model }) : $.model),
		PickedEffort: ($, { effort }) => (Schema.is(Effort)(effort) ? $.evolve({ effort }) : $.model),
		AnsweredGate: ($, { approve }) => $.evolve({ outcomes: (o) => ({ ...o, AnswerGate: pending("AnswerGate") }) })
			.run(ApplyWorkspaceAction.make({ id: $.props.id, action: { _tag: "AnswerGate", approve } })),
		OpenedTurnFile: ($, { path }) => $.evolve({ file: path, paneHidden: false }).run(push(workspaceRoute($.props.id, "changes"))),
		ReviewedTurn: ($) => $.evolve({ paneHidden: false }).run(push(workspaceRoute($.props.id, "changes"))),
		RequestedPane: ($, { pane }) => $.evolve({ paneHidden: false }).run(push(workspaceRoute($.props.id, pane))),
		ToggledChecks: ($, { open }) => $.evolve({ checksOpen: open }),
		ClickedClosePane: ($) => $.evolve({ paneHidden: true }).run(push(workspaceRoute($.props.id))),
		DraggedSplit: ($, { width }) => $.evolve({ split: clampSplit(width) }),
		PressedSplitKey: ($, { key }) => {
			const width = splitForKey($.model.split, inlineKey(key, $.reads.direction))
			return width === null ? $.model : $.evolve({ split: width })
		},
		RequestedLayoutReview: ($, { layout }) => $.evolve({ layout }),
		RequestedAddCommentReview: ($, { path, side, line, body }) => $.run(ApplyWorkspaceAction.make({ id: $.props.id, action: { _tag: "AddComment", path, side, line, body } })),
		RequestedDeleteCommentReview: ($, { comment }) => $.run(ApplyWorkspaceAction.make({ id: $.props.id, action: { _tag: "DeleteComment", comment } })),
		RequestedSendReview: ($) => $.evolve({ outcomes: (o) => ({ ...o, SendReview: pending("SendReview") }), error: null })
			.run(ApplyWorkspaceAction.make({ id: $.props.id, action: { _tag: "SendReview" } })),
		RequestedRerunChecks: ($, { check }) => $.evolve({ outcomes: (o) => ({ ...o, [`rerun:${check}`]: pending(`rerun:${check}`) }) })
			.run(ApplyWorkspaceAction.make({ id: $.props.id, action: { _tag: "RerunCheck", check } })),
		RequestedAutoFixChecks: ($, { on }) => $.run(ApplyWorkspaceAction.make({ id: $.props.id, action: { _tag: "SetAutoFix", on } })),
		RequestedAutoMergeChecks: ($, { on }) => $.run(ApplyWorkspaceAction.make({ id: $.props.id, action: { _tag: "SetAutoMerge", on } })),
		RequestedOpenFileTree: ($, { path }) => $.evolve({ file: path }),
		DismissedError: ($) => $.evolve({ error: null }),
	},
	view: (h, model) => {
		const props = h.props
		const result = h.queries.workspace
		const w = workspaceOf(result)
		if (w === undefined) {
			return h.div.attrs(sx(styles.page)).children(AsyncResult.isFailure(result)
				? Empty(h, { heading: "h2", title: "This workspace doesn’t exist", hint: "It may have been deleted, or the link is mistyped.", actions: [h.a.attrs({ href: homeHref() }).children("Start a workspace")] })
				: h.div.attrs(sx(styles.loading)).children(Skeleton(h, { label: "Loading workspace", shape: "rows", count: 6 })))
		}
		const status = statusOf(w)
		const busy = running(w)
		const pane = paneOf(model, props)
		const changed = changedFiles(w)
		const size = diffSize(w)
		const pr = w.pullRequest
		const checks = pr?.checks ?? []
		const summary = checksSummary(checks)
		const outcome = (request: string) => model.outcomes[request] ?? null
		const pendingOn = (request: string) => outcome(request)?._tag === "Pending"
		const mode = model.mode ?? w.turns.at(-1)?.mode ?? "code"
		const act = (action: WorkspaceAction) => WorkspacePageMessage.ClickedAction({ action })
		const drafts = w.comments.filter((c) => c.state === "draft").length

		const paneTabs: ReadonlyArray<{ readonly id: Pane; readonly label: string; readonly icon: Parameters<typeof TemplateIcon>[1]; readonly badge?: string; readonly bad?: boolean }> = [
			{ id: "changes", label: "Changes", icon: "files", ...(changed.length > 0 ? { badge: String(changed.length) } : {}) },
			{ id: "checks", label: "Checks", icon: "check", ...(summary.counts.failed > 0 ? { badge: String(summary.counts.failed), bad: true } : {}) },
			{ id: "terminal", label: "Terminal", icon: "terminal" },
			{ id: "browser", label: "Browser", icon: "globe" },
			{ id: "files", label: "Files", icon: "folder" },
		]

		const mergeBlocked = pr === null || pr.state !== "open" ? "No open pull request" : w.conflicts.length > 0 ? `Resolve the conflicts with ${w.base} first`
			: summary.state === "failed" ? "A check failed" : summary.state === "pending" ? "Checks are still running" : null
		const stripActions = [
			pr === null && changed.length > 0 && !busy && w.gate === null && h.button.key("create").attrs({ type: "button", "aria-disabled": pendingOn("CreatePullRequest") ? "true" : undefined, ...sx(...buttonStyle({ size: "sm", tone: "primary" })) })
				.on("click", act({ _tag: "CreatePullRequest" })).children(pendingOn("CreatePullRequest") ? "Creating…" : "Create PR"),
			pr !== null && pane !== "checks" && h.a.key("view").attrs({ href: workspaceHref(w.id, "checks"), title: `Pull request #${pr.number}`, ...sx(...buttonStyle({ size: "sm", emphasis: "outline", style: styles.prLink })) }).children(`#${pr.number}`),
			pr !== null && pr.state === "open" && summary.state === "failed" && !busy && h.button.key("fix").attrs({ type: "button", ...sx(...buttonStyle({ size: "sm", emphasis: "outline" })) })
				.on("click", act({ _tag: "FixChecks" })).children("Fix checks"),
			pr !== null && pr.state === "open" && h.button.key("merge").attrs({ type: "button", "aria-disabled": mergeBlocked !== null || pendingOn("Merge") ? "true" : undefined, title: mergeBlocked ?? `Merge into ${w.base}`, ...sx(...buttonStyle({ size: "sm", ...(mergeBlocked === null ? { tone: "primary" as const } : { emphasis: "outline" as const }), style: mergeBlocked === null ? undefined : styles.blocked })) })
				.on("click", act({ _tag: "Merge" })).children(pendingOn("Merge") ? "Merging…" : pr.autoMerge && summary.state === "pending" ? "Merging when green" : "Merge"),
			pr?.state === "merged" && !w.archived && h.button.key("archive").attrs({ type: "button", ...sx(...buttonStyle({ size: "sm", emphasis: "outline" })) })
				.on("click", act({ _tag: "Archive", archived: true })).children("Archive"),
		]

		const session = h.div.attrs(sx(styles.session)).children(
			h.div.attrs(sx(styles.viewport)).children(ConversationViewport(h, {
				key: w.id,
				props: {
					label: "Conversation with the agent",
					...(w.turns.at(-1) === undefined ? {} : { latest: w.turns.at(-1)!.id }),
					// unread opens on the agent's newest work: the first thing in its last turn
					...(w.unread && w.turns.at(-1)?.items[0] !== undefined ? { unread: itemDomId(w.id, w.turns.at(-1)!.items[0]!.id), unreadLabel: "Jump to what's new" } : {}),
				},
				slots: { content: h.div.attrs(sx(styles.scroll)).children(Conversation(h, {
					workspace: w, now: props.now, timeZone: props.timeZone, gateOutcome: outcome("AnswerGate"),
					answeredGate: (approve) => WorkspacePageMessage.AnsweredGate({ approve }),
					openedFile: (path) => WorkspacePageMessage.OpenedTurnFile({ path }),
					reviewed: () => WorkspacePageMessage.ReviewedTurn(),
				})) },
			})),
			h.div.attrs(sx(styles.dock)).children(
				(changed.length > 0 || pr !== null) && BranchStrip(h, {
					id: w.id, base: w.base, head: w.branch, ...size,
					sync: w.conflicts.length > 0 ? { state: "conflicts", files: w.conflicts.length } : w.behind > 0 ? { state: "behind", commits: w.behind } : null,
					...(w.conflicts.length > 0 || w.behind > 0 ? { syncAction: { label: pendingOn("UpdateBranch") ? "Starting…" : w.conflicts.length > 0 ? "Resolve" : "Update", pressed: act({ _tag: "UpdateBranch" }) } } : {}),
					pullRequest: pr === null ? null : { number: pr.number, state: pr.state },
					checks,
					checksOpen: model.checksOpen,
					toggledChecks: (open) => WorkspacePageMessage.ToggledChecks({ open }),
					checksPanel: pr === null ? [] : [Checks(h, {
						key: "popover",
						props: { id: w.id, checks, autoFix: pr.autoFix, autoMerge: pr.autoMerge, can: pr.state === "open" ? ["rerun", "auto"] : [], label: `Checks on #${pr.number}`, agentId: `agent-studio-checks-popover:${w.id}`,
							outcome: Object.values(model.outcomes).find((o) => o.request.startsWith("rerun:") && o._tag !== "Accepted") ?? null },
						onEmit: {
							RequestedRerun: ({ check }) => WorkspacePageMessage.RequestedRerunChecks({ check }),
							RequestedAutoFix: ({ on }) => WorkspacePageMessage.RequestedAutoFixChecks({ on }),
							RequestedAutoMerge: ({ on }) => WorkspacePageMessage.RequestedAutoMergeChecks({ on }),
						},
					})],
					actions: stripActions,
				}),
				w.queued.length > 0 && h.ul.attrs({ "aria-label": "Queued messages", ...sx(styles.queued) }).children(w.queued.map((q, i) => h.li.key(`${i}`).attrs({ title: q, ...sx(styles.queuedItem) }).children(`Queued: ${q}`))),
				Composer(h, {
					key: w.id,
					props: {
						label: "Message the agent",
						agentId: `agent-studio-composer:${w.id}`,
						placeholder: w.archived ? "Restore the workspace to keep working" : w.gate !== null ? "Answer the agent above first" : busy ? "Queue another message…" : mode === "ask" ? "Ask about the code…" : "Tell the agent what to do next…",
						busy,
						running: busy,
						disabledReason: w.archived ? "This workspace is archived." : null,
						hints: false,
					},
					onEmit: (event) => event._tag === "Sent" ? WorkspacePageMessage.SentComposer({ text: event.text }) : event._tag === "RequestedStop" ? WorkspacePageMessage.RequestedStopComposer() : undefined,
					slots: {
						tools: h.span.attrs(sx(styles.tools)).children(
							ModeSwitch(h, { value: mode, picked: (m) => WorkspacePageMessage.PickedMode({ mode: m }) }),
							PillSelect(h, { label: "Model", value: model.model ?? w.model, options: modelOptions, picked: (m) => WorkspacePageMessage.PickedModel({ model: m }) }),
							PillSelect(h, { label: "Effort", value: model.effort ?? w.effort, options: effortOptions, picked: (e) => WorkspacePageMessage.PickedEffort({ effort: e }) }),
						),
					},
				}),
			),
		)

		const paneBody = (p: Pane) => {
			switch (p) {
				case "changes": return changed.length === 0
					? Empty(h, { title: "No changes yet", hint: "The agent’s edits show here as it makes them." })
					: DiffReview(h, {
						key: w.id,
						props: {
							id: w.id, agentId: `agent-studio-review:${w.id}`, label: `Changes on ${w.branch}`,
							files: changed.map((f) => ({ path: f.path, before: f.before ?? "", after: f.after, ...(f.before === null ? { status: "added" as const } : {}) })),
							comments: w.comments, layout: model.layout, can: w.archived || pr?.state === "merged" ? [] : ["comment", "send"], outcome: outcome("SendReview"),
							sendLabel: busy ? "Send when the agent is done" : "Send to agent",
						},
						onEmit: {
							RequestedLayout: ({ layout }) => WorkspacePageMessage.RequestedLayoutReview({ layout }),
							RequestedAddComment: ({ path, side, line, body }) => WorkspacePageMessage.RequestedAddCommentReview({ path, side, line, body }),
							RequestedDeleteComment: ({ comment }) => WorkspacePageMessage.RequestedDeleteCommentReview({ comment }),
							RequestedSend: () => WorkspacePageMessage.RequestedSendReview(),
						},
					})
				case "checks": return pr === null
					? Empty(h, { title: "No pull request yet", hint: changed.length > 0 ? "Create a pull request and its checks show here." : "Once the agent changes something, open a pull request to run the checks.",
						actions: changed.length > 0 && !busy && w.gate === null ? [h.button.attrs({ type: "button", ...sx(...buttonStyle({ tone: "primary", size: "sm" })) }).on("click", act({ _tag: "CreatePullRequest" })).children("Create PR")] : [] })
					: [
						h.div.attrs(sx(styles.pr)).children(
							h.h2.attrs(sx(styles.prTitle)).children(pr.title, " ", h.span.attrs(sx(styles.prNumber)).children(`#${pr.number}`)),
							DiffStat(h, size),
						),
						pr.state === "merged" && h.p.attrs(sx(styles.hint)).children(`Merged into ${w.base}${pr.mergedAt === undefined ? "" : ` ${since(pr.mergedAt, props.now)}`}.`),
						Checks(h, {
							key: "pane",
							props: { id: w.id, checks, autoFix: pr.autoFix, autoMerge: pr.autoMerge, can: pr.state === "open" ? ["rerun", "auto"] : [], label: `Checks on #${pr.number}`, agentId: `agent-studio-checks:${w.id}`,
								outcome: Object.values(model.outcomes).find((o) => o.request.startsWith("rerun:") && o._tag !== "Accepted") ?? null },
							onEmit: {
								RequestedRerun: ({ check }) => WorkspacePageMessage.RequestedRerunChecks({ check }),
								RequestedAutoFix: ({ on }) => WorkspacePageMessage.RequestedAutoFixChecks({ on }),
								RequestedAutoMerge: ({ on }) => WorkspacePageMessage.RequestedAutoMergeChecks({ on }),
							},
						}),
						h.div.attrs(sx(styles.pr)).children(stripActions),
					]
				case "terminal": return Terminal(h, { label: "Terminal", entries: w.terminal, streaming: busy, empty: { title: "Nothing has run yet", hint: "Commands the agent runs show here with their output." } })
				case "browser": return BrowserPreview(h, { workspace: w })
				case "files": {
					const open = w.files.find((f) => f.path === model.file) ?? changed[0] ?? w.files[0]
					return w.files.length === 0
						? Empty(h, { title: "No files yet", hint: "Files the agent reads or writes show here." })
						: h.div.attrs(sx(styles.files)).children(
							h.div.attrs(sx(styles.tree)).children(FileTree(h, {
								key: w.id,
								props: { id: `${w.id}:files`, label: "Files", nodes: fileTree(w), selected: open?.path ?? null, agentId: `agent-studio-files:${w.id}`,
									defaultOpen: [...new Set(w.files.flatMap((f) => f.path.split("/").slice(0, -1).map((_, i, parts) => parts.slice(0, i + 1).join("/"))))] },
								onEmit: { RequestedOpenFile: ({ path }) => WorkspacePageMessage.RequestedOpenFileTree({ path }) },
							})),
							open !== undefined && h.div.attrs(sx(styles.editor)).children(FileEditor(h, {
								key: `${w.id}:${open.path}`,
								props: { id: `${w.id}:${open.path}`, path: open.path, value: open.after, language: open.path.endsWith(".css") ? "CSS" : open.path.endsWith(".sql") ? "SQL" : "TypeScript",
									readOnly: "Ask the agent to change it, or comment on the change.", can: [], agentId: `agent-studio-editor:${w.id}` },
								onEmit: { RequestedSave: () => undefined },
							})),
						)
				}
			}
		}

		const paneView = (p: Pane) => h.section.attrs({ "aria-label": paneTabs.find((t) => t.id === p)?.label ?? "Pane", ...sx(styles.pane) }).children(
			h.nav.attrs({ "aria-label": "Panes", ...sx(styles.tabs) }).children(
				paneTabs.map((tab) => h.a.key(tab.id).attrs({ href: workspaceHref(w.id, tab.id), "aria-current": tab.id === p ? "page" : undefined, ...sx(styles.tab, tab.id === p && styles.tabOn) }).children(
					TemplateIcon(h, tab.icon, 14), tab.label,
					tab.badge !== undefined && h.span.attrs(sx(styles.badge, tab.bad === true && styles.badgeBad)).children(tab.badge),
				)),
				h.button.attrs({ type: "button", "aria-label": model.wide ? "Close the pane" : "Back to the conversation", title: model.wide ? "Close" : "Back", ...sx(...buttonStyle({ size: "sm", emphasis: "ghost", iconOnly: true, style: styles.close })) })
					.on("click", WorkspacePageMessage.ClickedClosePane()).children(TemplateIcon(h, model.wide ? "close" : "back", 15)),
			),
			h.div.attrs(sx(styles.paneBody, (p === "files" || p === "terminal" || p === "browser") && styles.flush)).children(paneBody(p)),
		)

		return h.div.attrs(sx(styles.page)).children(h.div.attrs(sx(styles.measure)).onMount(TrackWidth({ at: 1100 }).pipe(Mount.map((wide) => WorkspacePageMessage.MeasuredWidth({ wide })))).children(
			h.header.attrs(sx(styles.header)).children(
				h.a.attrs({ href: homeHref(), "aria-label": "All workspaces", ...sx(styles.back) }).children(TemplateIcon(h, "back", 18)),
				h.div.attrs(sx(styles.titleBox)).children(
					h.h1.attrs({ title: w.title, ...sx(styles.title) }).children(w.title),
					h.div.attrs(sx(styles.meta)).children(
						h.span.attrs(sx(styles.hideSmall)).children(w.repo),
						h.span.attrs({ "aria-hidden": "true", ...sx(styles.hideSmall) }).children("·"),
						h.span.attrs({ title: w.branch, ...sx(styles.metaBranch) }).children(w.branch),
					),
				),
				statusWords[status] !== "" && h.span.attrs({ role: "status", ...sx(styles.status) }).children(WorkspaceGlyph(h, status), h.span.attrs(sx(styles.hideSmall)).children(statusWords[status])),
				h.div.attrs(sx(styles.actions)).children(
					busy && h.button.attrs({ type: "button", ...sx(...buttonStyle({ size: "sm", emphasis: "outline" })) }).on("click", act({ _tag: "Stop" })).children(pendingOn("Stop") ? "Stopping…" : "Stop"),
					w.archived && h.button.attrs({ type: "button", ...sx(...buttonStyle({ size: "sm", emphasis: "outline" })) }).on("click", act({ _tag: "Archive", archived: false })).children("Restore"),
					model.wide && pane === null && h.button.attrs({ type: "button", title: "Show changes", "aria-label": "Show the changes pane", ...sx(...buttonStyle({ size: "sm", emphasis: "ghost", iconOnly: true })) })
						.on("click", WorkspacePageMessage.RequestedPane({ pane: "changes" })).children(TemplateIcon(h, "panel", 15)),
				),
				!model.wide && pane === null && h.nav.attrs({ "aria-label": "Panes", ...sx(styles.paneLinks) }).children(
					paneTabs.slice(0, 3).map((tab) => h.a.key(tab.id).attrs({ href: workspaceHref(w.id, tab.id), title: tab.label, "aria-label": tab.badge === undefined ? tab.label : `${tab.label}, ${tab.badge}`, ...sx(styles.paneLink) }).children(
						TemplateIcon(h, tab.icon, 15), h.span.attrs(sx(styles.paneLinkLabel)).children(tab.label),
						tab.badge !== undefined && h.span.attrs(sx(styles.badge, tab.bad === true && styles.badgeBad)).children(tab.badge),
					)),
				),
			),
			model.error !== null && h.div.attrs({ role: "alert", ...sx(styles.error) }).children(
				h.span.children(model.error),
				h.button.attrs({ type: "button", ...sx(...buttonStyle({ size: "sm", emphasis: "ghost" })) }).on("click", WorkspacePageMessage.DismissedError()).children("Dismiss"),
			),
			drafts > 0 && pane !== "changes" && h.div.attrs({ role: "status", ...sx(styles.error, styles.notice) }).children(h.span.children(`${drafts} review ${drafts === 1 ? "comment" : "comments"} not sent yet.`),
				h.a.attrs({ href: workspaceHref(w.id, "changes"), ...sx(...buttonStyle({ size: "sm", emphasis: "ghost" })) }).children("Open review")),
			h.div.attrs(sx(styles.body)).children(
				pane === null ? session
					: !model.wide ? paneView(pane)
						: SplitPane(h, {
							label: "Resize the conversation",
							width: model.split,
							shown: "start",
							start: session,
							end: paneView(pane),
							pressedKey: (key) => WorkspacePageMessage.PressedSplitKey({ key }),
							dragged: ({ width, done }) => WorkspacePageMessage.DraggedSplit({ width, done }),
						}),
			),
		))
	},
})

/** The page with its query and Commands, over the root's `Workspaces`. */
export const WorkspacePage = WorkspacePageNoDeps.pipe(Component.provide(
	Layer.mergeAll(GetWorkspace.layer, ApplyWorkspaceAction.layer, MarkRead.layer).pipe(Layer.provide(WorkspacesLive)),
))
