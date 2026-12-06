import { Query } from "effect/ui"
import { Schema } from "effect"
import { AssistantState, AssistantTag } from "../domain/Workflow.ts"
import { Workflows } from "../services/Workflows.ts"
import { Unreachable } from "../../shared/sample.ts"

/** The assistant's conversation about one workflow, and the changes it proposes. */
export class GetAssistant extends Query.Service<GetAssistant>()("automation-builder/GetAssistant", {
	args: { id: Schema.String },
	success: AssistantState,
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [AssistantTag],
}) {
	static readonly layer = this.toLayer(Workflows.useSync((workflows) => ({ id }) => workflows.assistant(id)))
}
