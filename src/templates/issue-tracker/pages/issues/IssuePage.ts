import { Command, Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { accepted, Outcome, pending, refused } from "../../../../domain/Outcome.ts"
import { Value } from "../../../../domain/Record.ts"
import { Detail } from "../../../../kit/Detail.ts"
import { Edit } from "../../../../kit/Property.ts"
import { Empty, Skeleton } from "../../../../kit/States.ts"
import { sx } from "../../../../Sx.ts"
import { Toaster } from "../../../../Toast.ts"
import { color, font, space } from "../../../../tokens.stylex.ts"
import { frame, PageBar } from "../../../shared/Frame.ts"
import { IssuesTag, issueFields } from "../../domain/Issue.ts"
import { GetIssue } from "../../queries/GetIssue.ts"
import { IssueTrackerRoute } from "../../routes.ts"
import { Issues, IssuesLive } from "../../services/Issues.ts"

// `/issues/:id`: one issue on its own page, with every field editable in place. The link is the
// one to share; the list's Space peek is the quick look.

export const IssuePageMessage = UiSchema.TaggedEnum({
	RequestedEdit: Edit.fields,
	SucceededEditIssue: { request: Schema.String },
	FailedEditIssue: { request: Schema.String, reason: Schema.String },
})

/** The issue page's own write; it shares `Issues.update` with the list's UpdateIssue. */
export class EditIssue extends Command.Service<EditIssue>()("issue-tracker/EditIssue", {
	args: { request: Schema.String, id: Schema.String, key: Schema.String, value: Value },
	success: IssuePageMessage,
	mode: "queue",
	invalidates: () => [IssuesTag],
}) {
	static readonly layer = this.toLayer(Issues.useSync((issues) => ({ request, id, key, value }) =>
		issues.update({ id, key, value }).pipe(Effect.match({
			onSuccess: () => IssuePageMessage.SucceededEditIssue({ request }),
			onFailure: (error) => IssuePageMessage.FailedEditIssue({
				request, reason: error._tag === "IssueRefused" ? error.reason : "This issue no longer exists.",
			}),
		}))))
}

const styles = stylex.create({
	body: { width: "100%", maxWidth: 860, marginInline: "auto", paddingBlock: space.xl, paddingInline: { default: space.xl, "@container (max-width: 640px)": space.lg } },
	description: { margin: 0, color: color.fg, fontSize: font.base, lineHeight: 1.65 },
	none: { margin: 0, color: color.muted, fontSize: font.base },
})

export const IssuePageNoDeps = Html.component({
	name: "IssuePage",
	props: Schema.Struct({ id: Schema.String }),
	model: Schema.Struct({ outcomes: Schema.Array(Outcome) }),
	message: IssuePageMessage,
	queries: { detail: { query: GetIssue, args: ({ props }) => ({ id: props.id }) } },
	restore: () => ({ outcomes: [] }),
}).make({
	init: () => ({ outcomes: [] }),
	update: {
		RequestedEdit: ($, { request, item, key, value }) =>
			$.evolve({ outcomes: (o) => [...o.slice(-40), pending(request)] })
				.run(EditIssue.make({ request, id: item, key, value }).pipe(Command.afterRefetch("3 seconds"))),
		SucceededEditIssue: ($, { request }) => $.evolve({ outcomes: (o) => [...o.filter((x) => x.request !== request), accepted(request)] }),
		FailedEditIssue: ($, { request, reason }) => $.evolve({ outcomes: (o) => [...o.filter((x) => x.request !== request), refused(request, reason)] }),
	},
	view: (h, { outcomes }) => {
		const result = h.queries.detail
		const home = IssueTrackerRoute.print(IssueTrackerRoute.Issues())
		const current = AsyncResult.isSuccess(result) ? (result.value.issue.prefix ?? result.value.issue.title) : `ENG-${h.props.id}`
		return h.div.attrs(sx(frame.page)).children(Toaster(h, { style: frame.page, children: [h.div.attrs(sx(frame.page)).children(
			PageBar(h, { trail: [{ label: "Engineering", href: home }, { label: "Issues", href: home }, { label: current }] }),
			h.div.attrs(sx(frame.scroll)).children(h.div.attrs(sx(styles.body)).children(AsyncResult.match(result, {
				onInitial: () => Skeleton(h, { label: "Loading issue", shape: "text", count: 6 }),
				onFailure: () => Empty(h, { heading: "h2", title: "This issue doesn’t exist", hint: "It may have been deleted, or the link is mistyped.",
					actions: [h.a.attrs({ href: home }).children("Back to issues")] }),
				onSuccess: ({ value: { issue, description } }) => Detail(h, {
					key: issue.id,
					props: { record: issue, fields: issueFields, outcomes, titleEditable: true, agentId: `issue-tracker-issue:${issue.id}`, locale: "en-US" },
					slots: { body: description !== null
						? h.p.attrs(sx(styles.description)).children(description)
						: h.p.attrs(sx(styles.none)).children("No description yet.") },
					onEmit: { RequestedOpen: () => undefined, RequestedEdit: (e) => IssuePageMessage.RequestedEdit(e), RequestedAction: () => undefined },
				}),
			}))),
		)] }))
	},
})

export const IssuePage = IssuePageNoDeps.pipe(Component.provide(Layer.mergeAll(GetIssue.layer, EditIssue.layer).pipe(Layer.provide(IssuesLive))))
