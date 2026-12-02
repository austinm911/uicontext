import { Query } from "@effect/ui"
import { Schema } from "effect"
import { Task, TasksTag } from "../domain/Assistant.ts"
import { Assistant } from "../services/Assistant.ts"

/** The person's tasks, open and done. */
export class ListTasks extends Query.Service<ListTasks>()("personal-assistant/ListTasks", {
	success: Schema.Array(Task),
	staleTime: "30 seconds",
	tags: [TasksTag],
}) {
	static readonly layer = this.toLayer(Assistant.useSync((assistant) => () => assistant.tasks))
}
