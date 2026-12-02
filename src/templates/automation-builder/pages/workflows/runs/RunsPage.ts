import { Command, Component, Router, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../../../../agent/Agent.ts"
import { Button } from "../../../../../Button.ts"
import { RunDetail, RunHistory } from "../../../../../kit/Runs.ts"
import { Empty, Skeleton } from "../../../../../kit/States.ts"
import { sx } from "../../../../../Sx.ts"
import { color, font, space } from "../../../../../tokens.stylex.ts"
import { frame, PageBar, TemplateIcon } from "../../../../shared/Frame.ts"
import { WorkflowHeader } from "../../../components/WorkflowHeader.ts"
import { RunsTag } from "../../../domain/Workflow.ts"
import { GetRun } from "../../../queries/GetRun.ts"
import { GetWorkflow } from "../../../queries/GetWorkflow.ts"
import { ListRuns } from "../../../queries/ListRuns.ts"
import { runRoute, WorkflowRoute, workflowHref } from "../../../routes.ts"
import { Workflows, WorkflowsLive } from "../../../services/Workflows.ts"

// `/workflows/:id/runs` and `/workflows/:id/runs/:run`: a workflow's runs, newest first, with the
// selected run's steps and outputs beside them. Replay runs one again with the current steps, from
// the step that failed or from the start; the new run opens.

export const RunsPageMessage = UiSchema.TaggedEnum({
	OpenedRun: { id: Schema.String },
	RequestedReplay: { ids: Schema.Array(Schema.String), from: Schema.Literals(["failed", "start"]) },
	RequestedDeleteRuns: { ids: Schema.Array(Schema.String) },
	ClickedTestWorkflow: {},
	SucceededReplayRuns: { run: Schema.NullOr(Schema.String) },
	SucceededDeleteRuns: {},
})

export class ReplayRuns extends Command.Service<ReplayRuns>()("automation-builder/ReplayRuns", {
	args: { id: Schema.String, runs: Schema.Array(Schema.String), from: Schema.Literals(["failed", "start"]), at: Schema.String },
	success: RunsPageMessage,
	invalidates: () => [RunsTag],
}) {
	static readonly layer = this.toLayer(Workflows.useSync((workflows) => ({ id, runs, from, at }) =>
		workflows.replay(id, runs, from, at).pipe(Effect.orDie, Effect.map((replayed) => RunsPageMessage.SucceededReplayRuns({ run: replayed[0]?.id ?? null })))))
}

export class RunWorkflowTest extends Command.Service<RunWorkflowTest>()("automation-builder/RunWorkflowTest", {
	args: { id: Schema.String, at: Schema.String },
	success: RunsPageMessage,
	invalidates: () => [RunsTag],
}) {
	static readonly layer = this.toLayer(Workflows.useSync((workflows) => ({ id, at }) =>
		workflows.test(id, at).pipe(Effect.orDie, Effect.map((run) => RunsPageMessage.SucceededReplayRuns({ run: run.id })))))
}

export class DeleteRuns extends Command.Service<DeleteRuns>()("automation-builder/DeleteRuns", {
	args: { id: Schema.String, runs: Schema.Array(Schema.String) },
	success: RunsPageMessage,
	invalidates: () => [RunsTag],
}) {
	static readonly layer = this.toLayer(Workflows.useSync((workflows) => ({ id, runs }) => Effect.as(workflows.deleteRuns(id, runs), RunsPageMessage.SucceededDeleteRuns())))
}

const stacked = "@container (max-width: 880px)"
const styles = stylex.create({
	split: { display: "grid", gridTemplateColumns: { default: "minmax(0, 1fr) minmax(18rem, 26rem)", [stacked]: "minmax(0, 1fr)" },
		flexGrow: 1, minHeight: 0, overflowY: { default: "hidden", [stacked]: "auto" } },
	list: { display: "grid", alignContent: "start", minWidth: 0, minHeight: 0, overflowY: "auto", padding: { default: space.xl, "@container (max-width: 640px)": space.lg } },
	detail: { display: "grid", alignContent: "start", gap: space.md, minWidth: 0, minHeight: 0, overflowY: "auto", padding: space.xl,
		borderInlineStartWidth: { default: 1, [stacked]: 0 }, borderInlineStartStyle: "solid", borderInlineStartColor: color.line,
		borderBlockStartWidth: { default: 0, [stacked]: 1 }, borderBlockStartStyle: "solid", borderBlockStartColor: color.line },
	none: { margin: 0, color: color.muted, fontSize: font.sm },
	loading: { padding: space.xl },
	label: { display: { default: "inline", "@container (max-width: 640px)": "none" } },
})

const RunsPageProps = Schema.Struct({ id: Schema.String, run: Schema.NullOr(Schema.String), now: Schema.String })
type RunsPageProps = typeof RunsPageProps.Type
const RunsPageModel = Schema.Struct({ busy: Schema.Boolean })

const RunsPageAgent = Agent.contract({
	component: "RunsPage",
	message: RunsPageMessage,
	id: (props: RunsPageProps) => `runs-page:${props.id}`,
	label: (_model: typeof RunsPageModel.Type, props) => `Runs of ${props.id}`,
	snapshot: {
		schema: Schema.Struct({ workflow: Schema.String, run: Schema.NullOr(Schema.String) }),
		from: (_model, props) => ({ workflow: props.id, run: props.run }),
	},
	actions: {
		OpenedRun: { description: "Open a run by its id to see its steps" },
		RequestedReplay: { description: "Run these again with the current steps, from the failed step or from the start" },
		ClickedTestWorkflow: { description: "Run the workflow as a test" },
	},
})

const open = (id: string, run: string) => Router.push(WorkflowRoute, runRoute(id, run)).pipe(Command.asNoop)

export const RunsPageNoDeps = Html.component({
	name: "RunsPage",
	props: RunsPageProps,
	model: RunsPageModel,
	message: RunsPageMessage,
	queries: {
		workflow: { query: GetWorkflow, args: ({ props }) => ({ id: props.id }) },
		runs: { query: ListRuns, args: ({ props }) => ({ id: props.id }) },
		run: { query: GetRun, args: ({ props, queries }) => {
			const run = props.run ?? (AsyncResult.isSuccess(queries.runs) ? queries.runs.value[0]?.id : undefined)
			return run === undefined ? undefined : { id: props.id, run }
		} },
	},
	restore: () => ({ busy: false }),
}).make({
	init: () => ({ busy: false }),
	subscriptions: ($) => [RunsPageAgent($)],
	update: {
		OpenedRun: ($, { id }) => $.run(open($.props.id, id)),
		RequestedReplay: ($, { ids, from }) => $.evolve({ busy: true }).run(ReplayRuns.make({ id: $.props.id, runs: ids, from, at: $.props.now }).pipe(Command.afterRefetch("3 seconds"))),
		RequestedDeleteRuns: ($, { ids }) => $.run(DeleteRuns.make({ id: $.props.id, runs: ids }).pipe(Command.afterRefetch("3 seconds"))),
		ClickedTestWorkflow: ($) => ($.model.busy ? $.model : $.evolve({ busy: true }).run(RunWorkflowTest.make({ id: $.props.id, at: $.props.now }).pipe(Command.afterRefetch("3 seconds")))),
		SucceededReplayRuns: ($, { run }) => (run === null ? $.evolve({ busy: false }) : $.evolve({ busy: false }).run(open($.props.id, run))),
		SucceededDeleteRuns: ($) => ($.props.run !== null ? $.run(Router.push(WorkflowRoute, WorkflowRoute.Runs({ params: { id: $.props.id } })).pipe(Command.asNoop)) : $.model),
	},
	view: (h, { busy }) => {
		const home = WorkflowRoute.print(WorkflowRoute.Workflows())
		const workflow = h.queries.workflow
		const runs = AsyncResult.getOrElse(h.queries.runs, () => [])
		const selected = h.queries.run
		if (AsyncResult.isFailure(workflow)) {
			return h.div.attrs(sx(frame.page)).children(
				PageBar(h, { trail: [{ label: "Automations", href: home }, { label: "Not found" }] }),
				Empty(h, { heading: "h2", title: "This workflow doesn’t exist", hint: "It may have been deleted, or the link is mistyped.",
					actions: [h.a.attrs({ href: home }).children("All workflows")] }),
			)
		}
		const title = AsyncResult.isSuccess(workflow) ? workflow.value.title : "Workflow"
		const selectedId = h.props.run ?? runs[0]?.id ?? ""
		return h.div.attrs(sx(frame.page)).children(
			PageBar(h, {
				trail: [{ label: "Automations", href: home }, { label: title, href: workflowHref(h.props.id) }, { label: "Run history" }],
				actions: [Button(h, { tone: "primary", size: "sm" }).attrs({ "aria-label": "Test workflow", disabled: busy ? "" : undefined })
					.on("click", RunsPageMessage.ClickedTestWorkflow()).children(TemplateIcon(h, "pulse"), h.span.attrs(sx(styles.label)).children(busy ? "Running…" : "Test workflow"))],
			}),
			!AsyncResult.isSuccess(workflow)
				? h.div.attrs(sx(styles.loading)).children(Skeleton(h, { label: "Loading runs", shape: "rows", count: 5 }))
				: [
					WorkflowHeader(h, { id: h.props.id, title, description: workflow.value.description, status: workflow.value.status, tab: "runs", runs: runs.length }),
					h.div.attrs(sx(styles.split)).children(
						h.div.attrs(sx(styles.list)).children(runs.length === 0 && AsyncResult.isSuccess(h.queries.runs)
							? Empty(h, { title: "No runs yet", hint: "Test the workflow to see each step’s output here.",
								actions: [Button(h, { size: "sm" }).on("click", RunsPageMessage.ClickedTestWorkflow()).children("Test workflow")] })
							: RunHistory(h, { props: { label: "Runs", agentId: `runs:${h.props.id}`, runs, selected: selectedId,
								status: AsyncResult.isSuccess(h.queries.runs) ? "ready" : "loading", timeZone: "UTC", hideColumns: ["cost"] }, onEmit: {
								RequestedOpen: ({ id }) => RunsPageMessage.OpenedRun({ id }),
								RequestedReplay: ({ ids, from }) => RunsPageMessage.RequestedReplay({ ids, from }),
								RequestedDelete: ({ ids }) => RunsPageMessage.RequestedDeleteRuns({ ids }),
								RequestedStop: () => undefined,
							} })),
						h.aside.attrs({ "aria-label": "Run detail", ...sx(styles.detail) }).children(
							AsyncResult.isSuccess(selected) && selected.value !== null
								? RunDetail(h, { key: selected.value.run.id, props: { run: selected.value.run, steps: selected.value.steps, timeZone: "UTC" } })
								: AsyncResult.isSuccess(selected) || runs.length === 0
									? h.p.attrs(sx(styles.none)).children(h.props.run === null ? "Pick a run to see its steps." : "This run isn’t in the history any more.")
									: Skeleton(h, { label: "Loading run", shape: "text", count: 5 }),
						),
					),
				],
		)
	},
})

export const RunsPage = RunsPageNoDeps.pipe(Component.provide(
	Layer.mergeAll(GetWorkflow.layer, ListRuns.layer, GetRun.layer, ReplayRuns.layer, RunWorkflowTest.layer, DeleteRuns.layer).pipe(Layer.provide(WorkflowsLive)),
))
