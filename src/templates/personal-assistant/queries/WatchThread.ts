import { Query } from "@effect/ui"
import { Schema } from "effect"
import { TaskNotFound, Thread } from "../domain/Assistant.ts"
import { Assistants } from "../services/Assistants.ts"

/** A task's thread, browser and files, live: every plan tick, page and file as it happens. */
export class WatchThread extends Query.StreamService<WatchThread>()("personal-assistant/WatchThread", {
	args: { task: Schema.String },
	success: Thread,
	error: TaskNotFound,
}) {
	static readonly layer = this.toLayer(Assistants.useSync((assistants) => ({ task }) => assistants.thread(task)))
}
