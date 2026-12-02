import { Route } from "@effect/ui"
import { Schema } from "effect"

// Every screen of the workflow builder has a URL. Build links with `WorkflowRoute.print`, never by hand.
export const WorkflowRoute = Route.union({
	/** every workflow */
	Workflows: Route.make("/"),
	/** a workflow's editor: its canvas and the selected step's setup; `step` opens one step */
	Workflow: Route.make("/workflows/:id", { params: { id: Schema.String }, search: { step: Schema.optional(Schema.String) } }),
	/** a workflow's run history, on its newest run */
	Runs: Route.make("/workflows/:id/runs", { params: { id: Schema.String } }),
	Run: Route.make("/workflows/:id/runs/:run", { params: { id: Schema.String, run: Schema.String } }),
	NotFound: Route.make("/*"),
})
export type WorkflowRoute = typeof WorkflowRoute.Type

export const workflowHref = (id: string) => WorkflowRoute.print(WorkflowRoute.Workflow({ params: { id } }))
export const stepRoute = (id: string, step: string) => WorkflowRoute.Workflow({ params: { id }, search: { step } })
export const runsHref = (id: string) => WorkflowRoute.print(WorkflowRoute.Runs({ params: { id } }))
export const runRoute = (id: string, run: string) => WorkflowRoute.Run({ params: { id, run } })
