import { Query } from "@effect/ui"
import { Schema } from "effect"
import { Session, SessionNotFound } from "../domain/Session.ts"
import { Sessions } from "../services/Sessions.ts"

/** One session, live: its timeline, plan, files and checks as the agent changes them. */
export class GetSession extends Query.StreamService<GetSession>()("coding-agent/GetSession", {
	args: { id: Schema.String },
	success: Session,
	error: SessionNotFound,
}) {
	static readonly layer = this.toLayer(Sessions.useSync((sessions) => ({ id }) => sessions.watch(id)))
}
