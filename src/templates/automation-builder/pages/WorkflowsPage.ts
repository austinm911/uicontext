import { Command, Component, Router, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../../agent/Agent.ts"
import { Button } from "../../../Button.ts"
import { Empty, Skeleton } from "../../../kit/States.ts"
import { formatDateTime } from "../../../kit/Status.ts"
import { sx } from "../../../Sx.ts"
import { color, font, motion, radius, space } from "../../../tokens.stylex.ts"
import { since, timeZone } from "../../shared/clock.ts"
import { frame, PageBar, TemplateIcon } from "../../shared/Frame.ts"
import { statusLabel, type WorkflowSummary, WorkflowsTag } from "../domain/Workflow.ts"
import { ListWorkflows } from "../queries/ListWorkflows.ts"
import { WorkflowRoute, workflowHref } from "../routes.ts"
import { Workflows, WorkflowsLive } from "../services/Workflows.ts"

// `/`: every workflow, with its status, the apps it touches and how its last run went. New
// workflow creates a draft and opens its editor.

export const WorkflowsPageMessage = UiSchema.TaggedEnum({
	ClickedNewWorkflow: {},
	SucceededCreateWorkflow: { id: Schema.String },
})

export class CreateWorkflow extends Command.Service<CreateWorkflow>()("automation-builder/CreateWorkflow", {
	args: { title: Schema.String },
	success: WorkflowsPageMessage,
	invalidates: () => [WorkflowsTag],
}) {
	static readonly layer = this.toLayer(Workflows.useSync((workflows) => ({ title }) =>
		Effect.map(workflows.create({ title }), ({ id }) => WorkflowsPageMessage.SucceededCreateWorkflow({ id }))))
}

const narrow = "@container (max-width: 640px)"
const styles = stylex.create({
	body: { width: "100%", maxWidth: 1040, marginInline: "auto", paddingBlock: space.xl, paddingInline: { default: space.xl, [narrow]: space.lg },
		display: "grid", gap: space.lg },
	intro: { display: "grid", gap: space.xs },
	list: { display: "grid", margin: 0, padding: 0, listStyle: "none", borderWidth: 1, borderStyle: "solid", borderColor: color.line,
		borderRadius: radius.lg, overflow: "hidden", backgroundColor: color.panel },
	row: { display: "grid", gridTemplateColumns: { default: "minmax(0, 1fr) 7rem 9rem 10rem", [narrow]: "minmax(0, 1fr) auto" }, alignItems: "center",
		gap: space.lg, paddingBlock: space.lg, paddingInline: space.lg, textDecoration: "none", color: color.fg,
		backgroundColor: { default: "transparent", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } }, transitionProperty: "background-color", transitionDuration: motion.fast,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` }, outlineOffset: -2 },
	item: { borderTopWidth: { default: 1, ":first-child": 0 }, borderTopStyle: "solid", borderTopColor: color.line },
	name: { display: "grid", gap: space.xxs, minWidth: 0 },
	// two lines at most, so a long name can't push the list apart
	title: { fontWeight: 600, fontSize: font.base, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", overflowWrap: "anywhere" },
	hint: { color: color.muted, fontSize: font.sm, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	cell: { display: { default: "flex", [narrow]: "none" }, alignItems: "center", gap: space.sm, color: color.muted, fontSize: font.sm, minWidth: 0 },
	status: { display: "inline-flex", alignItems: "center", gap: space.sm, fontSize: font.sm, color: color.muted },
	dot: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: color.neutral },
	on: { backgroundColor: color.success },
	draft: { backgroundColor: color.caution },
	failed: { color: color.danger },
	head: { display: { default: "grid", [narrow]: "none" }, gridTemplateColumns: "minmax(0, 1fr) 7rem 9rem 10rem", gap: space.lg,
		paddingBlock: space.sm, paddingInline: space.lg, color: color.faint, fontSize: font.xs, fontWeight: 500, backgroundColor: color.raised,
		borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	label: { display: { default: "inline", [narrow]: "none" } },
})

const WorkflowsPageModel = Schema.Struct({ creating: Schema.Boolean })

const WorkflowsPageAgent = Agent.contract({
	component: "WorkflowsPage",
	message: WorkflowsPageMessage,
	id: () => "workflows",
	label: () => "Workflows",
	snapshot: { schema: Schema.Struct({ creating: Schema.Boolean }), from: (model: typeof WorkflowsPageModel.Type) => ({ creating: model.creating }) },
	actions: { ClickedNewWorkflow: { description: "Create a draft workflow and open its editor" } },
})

const Row = <M>(h: Html.H<M>, workflow: WorkflowSummary, now: string) =>
	h.li.key(workflow.id).attrs(sx(styles.item)).children(h.a.attrs({ href: workflowHref(workflow.id), ...sx(styles.row) }).children(
		h.span.attrs(sx(styles.name)).children(
			h.span.attrs(sx(styles.title)).children(workflow.title),
			h.span.attrs(sx(styles.hint)).children(`${workflow.steps} ${workflow.steps === 1 ? "step" : "steps"}${workflow.problems > 0 ? ` · ${workflow.problems} ${workflow.problems === 1 ? "needs" : "need"} setup` : ""} · ${workflow.apps.join(", ")}`),
		),
		h.span.attrs(sx(styles.status)).children(
			h.span.attrs({ "aria-hidden": "true", ...sx(styles.dot, workflow.status === "on" && styles.on, workflow.status === "draft" && styles.draft) }),
			statusLabel[workflow.status],
		),
		h.span.attrs(sx(styles.cell)).children(`${workflow.runs} ${workflow.runs === 1 ? "run" : "runs"}`),
		h.span.attrs(sx(styles.cell, workflow.lastRun?.status === "failed" && styles.failed)).children(
			workflow.lastRun === null ? "Never run" : h.span.children(`${workflow.lastRun.status === "failed" ? "Failed" : "Ran"} `,
				h.time.attrs({ datetime: workflow.lastRun.startedAt, title: formatDateTime(workflow.lastRun.startedAt, { timeZone }) }).children(since(workflow.lastRun.startedAt, now))),
		),
	))

export const WorkflowsPageNoDeps = Html.component({
	name: "WorkflowsPage",
	/** the app's clock, for "2 minutes ago" */
	props: Schema.Struct({ now: Schema.String }),
	model: WorkflowsPageModel,
	message: WorkflowsPageMessage,
	queries: { workflows: { query: ListWorkflows, args: () => ({}) } },
	restore: () => ({ creating: false }),
}).make({
	init: () => ({ creating: false }),
	subscriptions: ($) => [WorkflowsPageAgent($)],
	update: {
		ClickedNewWorkflow: ($) => ($.model.creating ? $.model : $.evolve({ creating: true }).run(CreateWorkflow.make({ title: "Untitled workflow" }).pipe(Command.afterRefetch("3 seconds")))),
		SucceededCreateWorkflow: ($, { id }) => $.evolve({ creating: false }).run(Router.push(WorkflowRoute, WorkflowRoute.Workflow({ params: { id } })).pipe(Command.asNoop)),
	},
	view: (h, { creating }) => {
		const result = h.queries.workflows
		return h.div.attrs(sx(frame.page)).children(
			PageBar(h, {
				trail: [{ label: "Automations" }],
				actions: [Button(h, { tone: "primary", size: "sm" }).attrs({ "aria-label": "New workflow", disabled: creating ? "" : undefined })
					.on("click", WorkflowsPageMessage.ClickedNewWorkflow()).children(TemplateIcon(h, "plus"), h.span.attrs(sx(styles.label)).children("New workflow"))],
			}),
			h.div.attrs(sx(frame.scroll)).children(h.div.attrs(sx(styles.body)).children(
				h.div.attrs(sx(styles.intro)).children(
					h.h1.attrs(sx(frame.title)).children("Workflows"),
					h.p.attrs(sx(frame.hint)).children("Each workflow starts from a trigger and runs its steps in order. Test one with sample data before you turn it on."),
				),
				AsyncResult.isSuccess(result)
					? result.value.length === 0
						? Empty(h, { title: "No workflows yet", hint: "Create one to connect a trigger to the steps that follow it.",
							actions: [Button(h, { tone: "primary", size: "sm" }).attrs({ disabled: creating ? "" : undefined })
								.on("click", WorkflowsPageMessage.ClickedNewWorkflow()).children("New workflow")] })
						: h.div.children(
							h.div.attrs({ "aria-hidden": "true", ...sx(styles.head) }).children(h.span.children("Workflow"), h.span.children("Status"), h.span.children("Runs"), h.span.children("Last run")),
							h.ul.attrs({ "aria-label": "Workflows", ...sx(styles.list) }).children(result.value.map((workflow) => Row(h, workflow, h.props.now))),
						)
					: Skeleton(h, { label: "Loading workflows", shape: "rows", count: 3 }),
			)),
		)
	},
})

export const WorkflowsPage = WorkflowsPageNoDeps.pipe(Component.provide(Layer.mergeAll(ListWorkflows.layer, CreateWorkflow.layer).pipe(Layer.provide(WorkflowsLive))))
