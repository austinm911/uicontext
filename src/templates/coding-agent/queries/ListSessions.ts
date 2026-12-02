import { Query } from "@effect/ui"
import { Schema } from "effect"
import { Session } from "../domain/Session.ts"
import { Sessions } from "../services/Sessions.ts"

/** Every session, live: the sidebar's statuses move as agents work. */
export class ListSessions extends Query.StreamService<ListSessions>()("coding-agent/ListSessions", {
	success: Schema.Array(Session),
}) {
	static readonly layer = this.toLayer(Sessions.useSync((sessions) => () => sessions.list))
}
