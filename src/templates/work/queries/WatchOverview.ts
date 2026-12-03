import { Query } from "@effect/ui"
import { Overview } from "../domain/Work.ts"
import { Work } from "../services/Work.ts"

/** Your tasks, scheduled tasks, apps and plugins, live: each task's state and dot as it changes. */
export class WatchOverview extends Query.StreamService<WatchOverview>()("work/WatchOverview", {
	success: Overview,
}) {
	static readonly layer = this.toLayer(Work.useSync((work) => () => work.overview))
}
