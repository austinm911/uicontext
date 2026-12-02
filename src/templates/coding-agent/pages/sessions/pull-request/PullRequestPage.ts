import { Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Command } from "@effect/ui"
import { Effect, Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Button } from "../../../../../Button.ts"
import { accepted, Outcome, pending, refused } from "../../../../../domain/Outcome.ts"
import { Diff } from "../../../../../kit/Diff.ts"
import { PullRequestCard } from "../../../../../kit/PullRequest.ts"
import { Empty, Skeleton } from "../../../../../kit/States.ts"
import { sx } from "../../../../../Sx.ts"
import { color, font, space } from "../../../../../tokens.stylex.ts"
import { frame, PageBar } from "../../../../shared/Frame.ts"
import { diffStat } from "../../../components/Timeline.ts"
import { failing } from "../../../domain/Session.ts"
import { GetSession } from "../../../queries/GetSession.ts"
import { sessionHref, sessionsHref } from "../../../routes.ts"
import { Sessions, SessionsLive } from "../../../services/Sessions.ts"

// `/sessions/:id/pull-request`: the session's pull request as a reviewer reads it: the card with
// its checks and review state, then every changed file's diff, and the approval at the end.

export const PullRequestPageMessage = UiSchema.TaggedEnum({
	RequestedReviewPullRequest: {},
	SucceededMarkReady: {},
	FailedMarkReady: { reason: Schema.String },
	ClickedApprove: {},
	SucceededApproveRevision: {},
	FailedApproveRevision: { reason: Schema.String },
})

const reasonOf = (error: { readonly _tag: string; readonly reason?: string }) =>
	error._tag === "SessionNotFound" ? "This session no longer exists." : (error.reason ?? "The runner refused.")

export class MarkReady extends Command.Service<MarkReady>()("coding-agent/MarkReady", {
	args: { id: Schema.String },
	success: PullRequestPageMessage,
}) {
	static readonly layer = this.toLayer(Sessions.useSync((sessions) => ({ id }) =>
		sessions.requestReview(id).pipe(Effect.match({
			onSuccess: () => PullRequestPageMessage.SucceededMarkReady(),
			onFailure: (error) => PullRequestPageMessage.FailedMarkReady({ reason: reasonOf(error) }),
		}))))
}

export class ApproveRevision extends Command.Service<ApproveRevision>()("coding-agent/ApproveRevision", {
	args: { id: Schema.String, revision: Schema.Number },
	success: PullRequestPageMessage,
}) {
	static readonly layer = this.toLayer(Sessions.useSync((sessions) => ({ id, revision }) =>
		sessions.review({ id, revision, action: "approve" }).pipe(Effect.match({
			onSuccess: () => PullRequestPageMessage.SucceededApproveRevision(),
			onFailure: (error) => PullRequestPageMessage.FailedApproveRevision({ reason: reasonOf(error) }),
		}))))
}

const styles = stylex.create({
	body: { display: "grid", alignContent: "start", gap: space.xl, width: "100%", maxWidth: 980, marginInline: "auto",
		paddingBlock: space.xl, paddingInline: { default: space.xl, "@container (max-width: 640px)": space.lg } },
	label: { margin: 0, color: color.faint, fontSize: font.xs, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase" },
	files: { display: "grid", gap: space.lg },
	footer: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: space.md },
	error: { margin: 0, color: color.danger, fontSize: font.sm },
})

export const PullRequestPageNoDeps = Html.component({
	name: "PullRequestPage",
	props: Schema.Struct({ id: Schema.String }),
	model: Schema.Struct({ outcome: Schema.NullOr(Outcome), approving: Schema.Boolean, error: Schema.NullOr(Schema.String) }),
	message: PullRequestPageMessage,
	queries: { session: { query: GetSession, args: ({ props }) => ({ id: props.id }) } },
	restore: () => ({ outcome: null, approving: false, error: null }),
}).make({
	init: () => ({ outcome: null, approving: false, error: null }),
	update: {
		RequestedReviewPullRequest: ($) => $.evolve({ outcome: pending("review") }).run(MarkReady.make({ id: $.props.id })),
		SucceededMarkReady: ($) => $.evolve({ outcome: accepted("review") }),
		FailedMarkReady: ($, { reason }) => $.evolve({ outcome: refused("review", reason) }),
		ClickedApprove: ($) => {
			const session = AsyncResult.isSuccess($.queries.session) ? $.queries.session.value : undefined
			return session === undefined || $.model.approving ? $.model
				: $.evolve({ approving: true, error: null }).run(ApproveRevision.make({ id: session.id, revision: session.revision }))
		},
		SucceededApproveRevision: ($) => $.evolve({ approving: false }),
		FailedApproveRevision: ($, { reason }) => $.evolve({ approving: false, error: reason }),
	},
	view: (h, model) => {
		const result = h.queries.session
		const session = AsyncResult.isSuccess(result) ? result.value : undefined
		const trail = [{ label: session?.title ?? "Session", href: sessionHref(h.props.id) }, { label: "Pull request" }]
		const content = () => {
			if (session === undefined) {
				return AsyncResult.isFailure(result)
					? Empty(h, { heading: "h2", title: "This session doesn’t exist", actions: [h.a.attrs({ href: sessionsHref() }).children("Back to sessions")] })
					: Skeleton(h, { label: "Loading pull request", shape: "block" })
			}
			const pr = session.pullRequest
			if (pr === null) {
				return Empty(h, { heading: "h2", title: "No pull request yet", hint: "The agent opens one once its tests pass.",
					actions: [h.a.attrs({ href: sessionHref(session.id) }).children("Back to the session")] })
			}
			const changed = session.files.filter((f) => session.changed.includes(f.path))
			return [
				PullRequestCard(h, {
					key: session.id,
					props: {
						id: `${session.id}:pr-page`, agentId: `coding-agent-pr-page:${session.id}`, title: pr.title, number: `#${pr.number}`,
						repository: session.repo, head: session.branch, base: session.base, state: pr.state, diff: diffStat(session), checks: pr.checks,
						review: { state: pr.review }, attribution: "Opened by Rune for Maya Chen",
						owner: { label: "Session", href: sessionHref(session.id) },
						can: pr.state === "draft" ? ["review"] : [], reviewLabel: "Mark ready for review", outcome: model.outcome,
					},
					onEmit: { RequestedReview: () => PullRequestPageMessage.RequestedReviewPullRequest(), RequestedMerge: () => undefined, RequestedRerun: () => undefined },
				}),
				h.h2.attrs(sx(styles.label)).children(`Files changed · ${changed.length}`),
				h.div.attrs(sx(styles.files)).children(changed.map((file) => Diff(h, {
					key: `${file.path}:${session.revision}`,
					props: { id: `${session.id}:pr:${file.path}`, agentId: `coding-agent-pr-diff:${session.id}:${file.path}:${session.revision}`,
						kind: "code", before: file.before ?? "", after: file.after, title: file.path, context: 3 },
				}))),
				h.div.attrs(sx(styles.footer)).children(
					model.error !== null ? h.p.attrs({ role: "alert", ...sx(styles.error) }).children(model.error)
						: h.p.attrs(sx(frame.hint)).children(failing(session) > 0 ? "Fix the failing tests before approving." : `Revision ${session.revision} of ${session.branch}`),
					Button(h, { tone: "primary" }).disabled(session.state !== "review" || failing(session) > 0 || model.approving)
						.on("click", PullRequestPageMessage.ClickedApprove()).children(session.state === "approved" ? "Approved" : model.approving ? "Approving…" : "Approve revision"),
				),
			]
		}
		return h.div.attrs(sx(frame.page)).children(
			PageBar(h, { trail }),
			h.div.attrs(sx(frame.scroll)).children(h.div.attrs(sx(styles.body)).children(content())),
		)
	},
})

export const PullRequestPage = PullRequestPageNoDeps.pipe(Component.provide(
	Layer.mergeAll(GetSession.layer, MarkReady.layer, ApproveRevision.layer).pipe(Layer.provide(SessionsLive)),
))
