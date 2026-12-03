import { Query } from "@effect/ui"
import { RunsTag, TaskUsage } from "../domain/Workflow.ts"
import { Workflows } from "../services/Workflows.ts"

/** Tasks used this month against the plan's limit, by workflow. */
export class GetUsage extends Query.Service<GetUsage>()("automation-builder/GetUsage", {
	success: TaskUsage,
	staleTime: "30 seconds",
	tags: [RunsTag],
}) {
	static readonly layer = this.toLayer(Workflows.useSync((workflows) => () => workflows.usage))
}
