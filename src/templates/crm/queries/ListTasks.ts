import { Query } from "effect/ui"
import { Schema } from "effect"
import { CrmTag, Task } from "../domain/Crm.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Crm } from "../services/Crm.ts"

/** Every task, done or not. */
export class ListTasks extends Query.Service<ListTasks>()("crm/ListTasks", {
	success: Schema.Array(Task),
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [CrmTag],
}) {
	static readonly layer = this.toLayer(Crm.useSync((crm) => () => crm.tasks))
}
