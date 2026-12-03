import { Command, Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../../../agent/Agent.ts"
import { Button } from "../../../../Button.ts"
import { Dialog, DialogFooter, DialogHeader } from "../../../../Dialog.ts"
import { accepted, Outcome, pending, refused } from "../../../../domain/Outcome.ts"
import { Empty, Skeleton } from "../../../../kit/States.ts"
import { StatusBadge } from "../../../../kit/Status.ts"
import { sx } from "../../../../Sx.ts"
import { color, font, space } from "../../../../tokens.stylex.ts"
import { frame, PageBar } from "../../../shared/Frame.ts"
import { clampSplit, SPLIT, SplitPane, splitForKey } from "../../components/SplitPane.ts"
import { Timeline } from "../../components/Timeline.ts"
import { Workbench, WorkbenchPane } from "../../components/Workbench.ts"
import { failing, type Session, stateBadge } from "../../domain/Session.ts"
import { GetSession } from "../../queries/GetSession.ts"
import { sessionsHref } from "../../routes.ts"
import { Sessions, SessionsLive } from "../../services/Sessions.ts"
import { direction, inlineKey } from "../../../../Direction.ts"

// `/sessions/:id`: one session as a resizable two-pane workspace. The timeline (task, plan,
// approval gate, conversation, tool calls, pull request) on the start side; the workbench (editor
// with file tabs, changes, terminal, tests, browser) on the end side. Below 900px the panes stack
// and a toggle picks one. The session streams from the runner, so everything moves as the agent
// works; every write is a Command below.

export const SessionPageMessage = UiSchema.TaggedEnum({
	SelectedPane: { pane: WorkbenchPane },
	OpenedFile: { path: Schema.String },
	SelectedTab: { path: Schema.String },
	ClosedTab: { path: Schema.String },
	SelectedChange: { path: Schema.String },
	DraggedSplit: { width: Schema.Number, done: Schema.Boolean },
	PressedSplitKey: { key: Schema.String },
	SelectedStackedPane: { pane: Schema.Literals(["start", "end"]) },
	ChoseGate: { choice: Schema.String },
	SucceededAnswerGate: {},
	FailedAnswerGate: { reason: Schema.String },
	ClickedRequestFix: {},
	ClickedStop: {},
	SucceededStopSession: {},
	FailedStopSession: { reason: Schema.String },
	ClickedApprove: {},
	CancelledApproval: {},
	ConfirmedApproval: {},
	/** an agent approves one exact revision */
	RequestedApproveRevision: { revision: Schema.Number },
	SucceededReviewSession: {},
	FailedReviewSession: { reason: Schema.String },
	SentNote: { text: Schema.String },
	RequestedSaveFile: { path: Schema.String, value: Schema.String },
	SucceededSaveSessionFile: { path: Schema.String, request: Schema.String },
	FailedSaveSessionFile: { path: Schema.String, request: Schema.String, reason: Schema.String },
	RequestedReviewPullRequest: {},
	SucceededRequestPullRequestReview: {},
	FailedRequestPullRequestReview: { reason: Schema.String },
	DismissedError: {},
})
type SessionPageMessage = typeof SessionPageMessage.Type

const refusalOf = (error: { readonly _tag: string; readonly reason?: string }) =>
	error._tag === "SessionNotFound" ? "This session no longer exists." : (error.reason ?? "The runner refused.")

export class AnswerGate extends Command.Service<AnswerGate>()("coding-agent/AnswerGate", {
	args: { id: Schema.String, gate: Schema.String, approve: Schema.Boolean },
	success: SessionPageMessage,
}) {
	static readonly layer = this.toLayer(Sessions.useSync((sessions) => (answer) =>
		sessions.answerGate(answer).pipe(Effect.match({
			onSuccess: () => SessionPageMessage.SucceededAnswerGate(),
			onFailure: (error) => SessionPageMessage.FailedAnswerGate({ reason: refusalOf(error) }),
		}))))
}

export class ReviewSession extends Command.Service<ReviewSession>()("coding-agent/ReviewSession", {
	args: { id: Schema.String, revision: Schema.Number, action: Schema.Literals(["fix", "approve"]) },
	success: SessionPageMessage,
}) {
	static readonly layer = this.toLayer(Sessions.useSync((sessions) => (review) =>
		sessions.review(review).pipe(Effect.match({
			onSuccess: () => SessionPageMessage.SucceededReviewSession(),
			onFailure: (error) => SessionPageMessage.FailedReviewSession({ reason: refusalOf(error) }),
		}))))
}

export class StopSession extends Command.Service<StopSession>()("coding-agent/StopSession", {
	args: { id: Schema.String },
	success: SessionPageMessage,
}) {
	static readonly layer = this.toLayer(Sessions.useSync((sessions) => ({ id }) =>
		sessions.stop(id).pipe(Effect.match({
			onSuccess: () => SessionPageMessage.SucceededStopSession(),
			onFailure: (error) => SessionPageMessage.FailedStopSession({ reason: refusalOf(error) }),
		}))))
}

/** A note from the person; silent, since the session's stream shows it. */
export class AddNote extends Command.Service<AddNote>()("coding-agent/AddNote", {
	args: { id: Schema.String, text: Schema.String },
}) {
	static readonly layer = this.toLayer(Sessions.useSync((sessions) => (note) => Effect.ignore(sessions.note(note))))
}

export class SaveSessionFile extends Command.Service<SaveSessionFile>()("coding-agent/SaveSessionFile", {
	args: { id: Schema.String, path: Schema.String, value: Schema.String, request: Schema.String },
	success: SessionPageMessage,
	mode: "queue",
}) {
	static readonly layer = this.toLayer(Sessions.useSync((sessions) => ({ id, path, value, request }) =>
		sessions.saveFile({ id, path, value }).pipe(Effect.match({
			onSuccess: () => SessionPageMessage.SucceededSaveSessionFile({ path, request }),
			onFailure: (error) => SessionPageMessage.FailedSaveSessionFile({ path, request, reason: refusalOf(error) }),
		}))))
}

export class RequestPullRequestReview extends Command.Service<RequestPullRequestReview>()("coding-agent/RequestPullRequestReview", {
	args: { id: Schema.String },
	success: SessionPageMessage,
}) {
	static readonly layer = this.toLayer(Sessions.useSync((sessions) => ({ id }) =>
		sessions.requestReview(id).pipe(Effect.match({
			onSuccess: () => SessionPageMessage.SucceededRequestPullRequestReview(),
			onFailure: (error) => SessionPageMessage.FailedRequestPullRequestReview({ reason: refusalOf(error) }),
		}))))
}

const SessionPageProps = Schema.Struct({ id: Schema.String, timeZone: Schema.String })
type SessionPageProps = typeof SessionPageProps.Type
const SessionPageModel = Schema.Struct({
	pane: WorkbenchPane,
	/** the files open in the editor, in tab order; null until the person opens or closes one */
	tabs: Schema.NullOr(Schema.Array(Schema.String)),
	active: Schema.NullOr(Schema.String),
	diffFile: Schema.NullOr(Schema.String),
	split: Schema.Number,
	stacked: Schema.Literals(["start", "end"]),
	saves: Schema.Record(Schema.String, Outcome),
	saveCount: Schema.Number,
	reviewOutcome: Schema.NullOr(Outcome),
	confirming: Schema.Boolean,
	working: Schema.Boolean,
	error: Schema.NullOr(Schema.String),
})
type SessionPageModel = typeof SessionPageModel.Type

/** The tabs on screen: the person's, or the changed files before they've touched any. */
const tabsOf = (model: SessionPageModel, session: Session | undefined) =>
	model.tabs ?? (session === undefined ? [] : session.changed.slice(0, 2))
const activeOf = (model: SessionPageModel, session: Session | undefined) => {
	const tabs = tabsOf(model, session)
	return model.active !== null && tabs.includes(model.active) ? model.active : (tabs[0] ?? null)
}

const sessionOf = (result: AsyncResult.AsyncResult<Session, unknown>) => (AsyncResult.isSuccess(result) ? result.value : undefined)

const SessionAgent = Agent.contract({
	component: "SessionPage",
	message: SessionPageMessage,
	id: (props: SessionPageProps) => `coding-agent-session:${props.id}`,
	label: (_model: SessionPageModel, props: SessionPageProps) => `Session ${props.id}`,
	snapshot: {
		schema: Schema.Struct({ pane: Schema.String, openFiles: Schema.Array(Schema.String), working: Schema.Boolean }),
		from: (model, props) => ({ pane: model.pane, openFiles: model.tabs ?? [], working: model.working || props.id === "" }),
	},
	actions: {
		SelectedPane: { description: "Show a workbench pane: editor, changes, terminal, tests or browser" },
		OpenedFile: { description: "Open a file of the working copy in the editor, by its path" },
		ClickedRequestFix: { description: "Ask the agent to fix the failing tests" },
		ClickedStop: { description: "Stop the agent where it is; a note picks the work back up" },
		RequestedApproveRevision: { description: "Approve one exact revision of the session's changes", consequential: true,
			target: (_model, props) => ({ session: props.id }) },
		SentNote: { description: "Add a note to the session's conversation" },
	},
})

const styles = stylex.create({
	stackedTabs: { display: { default: "none", "@container (max-width: 899px)": "flex" }, flexShrink: 0, paddingInline: space.lg, paddingBlock: space.sm,
		borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	error: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.md, flexShrink: 0, paddingInline: space.xl, paddingBlock: space.sm,
		color: color.danger, fontSize: font.sm, backgroundColor: `color-mix(in srgb, ${color.danger} 8%, ${color.panel})`,
		borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	loading: { padding: space.xl },
	hideNarrow: { display: { default: "inline", "@container (max-width: 640px)": "none" } },
})

export const SessionPageNoDeps = Html.component({
	name: "SessionPage",
	props: SessionPageProps,
	model: SessionPageModel,
	message: SessionPageMessage,
	reads: { direction },
	queries: { session: { query: GetSession, args: ({ props }) => ({ id: props.id }) } },
	restore: (model) => ({ ...model, saves: {}, reviewOutcome: null, confirming: false, working: false, error: null }),
}).make({
	init: () => ({ pane: "changes", tabs: null, active: null, diffFile: null, split: SPLIT.initial, stacked: "start", saves: {}, saveCount: 0,
		reviewOutcome: null, confirming: false, working: false, error: null }),
	subscriptions: ($) => [SessionAgent($)],
	update: {
		SelectedPane: ($, { pane }) => $.evolve({ pane, stacked: "end" }),
		OpenedFile: ($, { path }) => {
			const tabs = tabsOf($.model, sessionOf($.queries.session))
			return $.evolve({ tabs: tabs.includes(path) ? tabs : [...tabs, path], active: path, pane: "editor", stacked: "end" })
		},
		SelectedTab: ($, { path }) => $.evolve({ active: path }),
		ClosedTab: ($, { path }) => {
			const tabs = tabsOf($.model, sessionOf($.queries.session))
			const index = tabs.indexOf(path)
			const rest = tabs.filter((t) => t !== path)
			const active = activeOf($.model, sessionOf($.queries.session))
			return $.evolve({ tabs: rest, active: active === path ? (rest[Math.min(index, rest.length - 1)] ?? null) : active })
		},
		SelectedChange: ($, { path }) => $.evolve({ diffFile: path }),
		DraggedSplit: ($, { width }) => $.evolve({ split: clampSplit(width) }),
		PressedSplitKey: ($, { key }) => {
			const width = splitForKey($.model.split, inlineKey(key, $.reads.direction))
			return width === null ? $.model : $.evolve({ split: width })
		},
		SelectedStackedPane: ($, { pane }) => $.evolve({ stacked: pane }),
		ChoseGate: ($, { choice }) => {
			const session = sessionOf($.queries.session)
			if (session?.gate?.state !== "pending") return $.model
			return $.evolve({ working: true, error: null }).run(AnswerGate.make({ id: session.id, gate: session.gate.id, approve: choice === "approve" }))
		},
		SucceededAnswerGate: ($) => $.evolve({ working: false }),
		FailedAnswerGate: ($, { reason }) => $.evolve({ working: false, error: reason }),
		ClickedRequestFix: ($) => {
			const session = sessionOf($.queries.session)
			if (session === undefined || session.state !== "review" || failing(session) === 0) return $.model
			return $.evolve({ working: true, error: null, pane: "terminal" }).run(ReviewSession.make({ id: session.id, revision: session.revision, action: "fix" }))
		},
		ClickedStop: ($) => {
			const session = sessionOf($.queries.session)
			if (session === undefined || (session.state !== "working" && session.state !== "fixing") || $.model.working) return $.model
			return $.evolve({ working: true, error: null }).run(StopSession.make({ id: session.id }))
		},
		SucceededStopSession: ($) => $.evolve({ working: false }),
		FailedStopSession: ($, { reason }) => $.evolve({ working: false, error: reason }),
		ClickedApprove: ($) => $.evolve({ confirming: true }),
		CancelledApproval: ($) => $.evolve({ confirming: false }),
		ConfirmedApproval: ($) => {
			const session = sessionOf($.queries.session)
			if (session === undefined) return $.evolve({ confirming: false })
			return $.evolve({ confirming: false, working: true, error: null }).run(ReviewSession.make({ id: session.id, revision: session.revision, action: "approve" }))
		},
		RequestedApproveRevision: ($, { revision }) =>
			$.evolve({ working: true, error: null }).run(ReviewSession.make({ id: $.props.id, revision, action: "approve" })),
		SucceededReviewSession: ($) => $.evolve({ working: false }),
		FailedReviewSession: ($, { reason }) => $.evolve({ working: false, error: reason }),
		SentNote: ($, { text }) => $.run(AddNote.make({ id: $.props.id, text })),
		RequestedSaveFile: ($, { path, value }) => {
			const request = `save-${$.model.saveCount + 1}`
			return $.evolve({ saveCount: (n) => n + 1, saves: (s) => ({ ...s, [path]: pending(request) }) })
				.run(SaveSessionFile.make({ id: $.props.id, path, value, request }))
		},
		SucceededSaveSessionFile: ($, { path, request }) => $.evolve({ saves: (s) => ({ ...s, [path]: accepted(request) }) }),
		FailedSaveSessionFile: ($, { path, request, reason }) => $.evolve({ saves: (s) => ({ ...s, [path]: refused(request, reason) }) }),
		RequestedReviewPullRequest: ($) =>
			$.evolve({ reviewOutcome: pending("review") }).run(RequestPullRequestReview.make({ id: $.props.id })),
		SucceededRequestPullRequestReview: ($) => $.evolve({ reviewOutcome: accepted("review") }),
		FailedRequestPullRequestReview: ($, { reason }) => $.evolve({ reviewOutcome: refused("review", reason) }),
		DismissedError: ($) => $.evolve({ error: null }),
	},
	view: (h, model) => {
		const result = h.queries.session
		const session = sessionOf(result)
		// two crumbs: the repository and branch are in the timeline's header
		const trail = [{ label: "Sessions", href: sessionsHref() }, { label: session?.title ?? "Session" }]
		if (session === undefined) {
			return h.div.attrs(sx(frame.page)).children(
				PageBar(h, { trail }),
				AsyncResult.isFailure(result)
					? Empty(h, { heading: "h2", title: "This session doesn’t exist", hint: "It may have been deleted, or the link is mistyped.",
						actions: [h.a.attrs({ href: sessionsHref() }).children("Back to sessions")] })
					: h.div.attrs(sx(styles.loading)).children(Skeleton(h, { label: "Loading session", shape: "rows", count: 6 })),
			)
		}
		const failed = failing(session)
		const reviewable = session.state === "review"
		return h.div.attrs(sx(frame.page)).children(
			PageBar(h, {
				trail,
				actions: [
					h.span.attrs(sx(styles.hideNarrow)).children(StatusBadge(h, stateBadge(session))),
					(session.state === "working" || session.state === "fixing") && Button(h, { size: "sm", emphasis: "outline" }).disabled(model.working)
						.on("click", SessionPageMessage.ClickedStop()).children(model.working ? "Stopping…" : "Stop"),
					reviewable && failed > 0 && Button(h, { size: "sm", emphasis: "outline" }).disabled(model.working)
						.on("click", SessionPageMessage.ClickedRequestFix()).children("Request fix"),
					// Approve shows once there's a revision to approve; while the agent works there's nothing to press
					(reviewable || session.state === "approving" || session.state === "approved") &&
						Button(h, { size: "sm", tone: "primary" }).disabled(!reviewable || failed > 0 || model.working)
							.attrs({ title: failed > 0 ? "Fix the failing tests first" : undefined })
							.on("click", SessionPageMessage.ClickedApprove()).children(session.state === "approved" ? "Approved" : session.state === "approving" ? "Approving…" : "Approve"),
				],
			}),
			model.error !== null && h.div.attrs({ role: "alert", ...sx(styles.error) }).children(
				h.span.children(model.error),
				Button(h, { size: "sm", emphasis: "ghost" }).on("click", SessionPageMessage.DismissedError()).children("Dismiss"),
			),
			h.div.attrs(sx(styles.stackedTabs)).children(h.div.attrs({ role: "group", "aria-label": "Show", ...sx(frame.segmented) }).children(
				([["start", "Timeline"], ["end", "Workspace"]] as const).map(([pane, label]) =>
					h.button.key(pane).attrs({ type: "button", "aria-pressed": String(model.stacked === pane), ...sx(frame.segment, model.stacked === pane && frame.segmentOn) })
						.on("click", SessionPageMessage.SelectedStackedPane({ pane })).children(label)),
			)),
			SplitPane(h, {
				label: "Resize the timeline",
				width: model.split,
				shown: model.stacked,
				pressedKey: (key) => SessionPageMessage.PressedSplitKey({ key }),
				dragged: ({ width, done }) => SessionPageMessage.DraggedSplit({ width, done }),
				start: Timeline(h, {
					session, timeZone: h.props.timeZone, reviewOutcome: model.reviewOutcome,
					choseGate: (choice) => SessionPageMessage.ChoseGate({ choice }),
					sentNote: (text) => SessionPageMessage.SentNote({ text }),
					requestedReview: () => SessionPageMessage.RequestedReviewPullRequest(),
				}),
				end: Workbench(h, {
					session, pane: model.pane, tabs: tabsOf(model, session), active: activeOf(model, session), diffFile: model.diffFile,
					saves: model.saves, timeZone: h.props.timeZone,
					selectedPane: (pane) => SessionPageMessage.SelectedPane({ pane }),
					openedFile: (path) => SessionPageMessage.OpenedFile({ path }),
					selectedTab: (path) => SessionPageMessage.SelectedTab({ path }),
					closedTab: (path) => SessionPageMessage.ClosedTab({ path }),
					selectedChange: (path) => SessionPageMessage.SelectedChange({ path }),
					requestedSave: ({ path, value }) => SessionPageMessage.RequestedSaveFile({ path, value }),
				}),
			}),
			Dialog(h, { open: model.confirming, label: "Approve this revision?", size: "sm", onClose: SessionPageMessage.CancelledApproval(), children: [
				DialogHeader(h, { title: "Approve this revision?", description: `Mark revision ${session.revision} of “${session.title}” as approved and its pull request ready to merge.` }),
				DialogFooter(h, [Button(h).on("click", SessionPageMessage.CancelledApproval()).children("Cancel"),
					Button(h, { tone: "primary" }).on("click", SessionPageMessage.ConfirmedApproval()).children("Approve revision")]),
			] }),
		)
	},
})

/** The page with its query and Commands, over the root's `Sessions`. */
export const SessionPage = SessionPageNoDeps.pipe(Component.provide(
	Layer.mergeAll(GetSession.layer, AnswerGate.layer, ReviewSession.layer, StopSession.layer, AddNote.layer, SaveSessionFile.layer, RequestPullRequestReview.layer)
		.pipe(Layer.provide(SessionsLive)),
))
