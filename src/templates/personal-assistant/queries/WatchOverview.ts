import { Query } from "@effect/ui"
import { Overview } from "../domain/Assistant.ts"
import { Assistants } from "../services/Assistants.ts"

/** The workspace's assistants and tasks, live: each task's age, dot and state as it changes. */
export class WatchOverview extends Query.StreamService<WatchOverview>()("personal-assistant/WatchOverview", {
	success: Overview,
}) {
	static readonly layer = this.toLayer(Assistants.useSync((assistants) => () => assistants.overview))
}
