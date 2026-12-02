import { Query } from "@effect/ui"
import { Schema } from "effect"
import { AgendaEvent, AgendaTag } from "../domain/Assistant.ts"
import { Assistant } from "../services/Assistant.ts"

/** Today's calendar, in order. */
export class ListAgenda extends Query.Service<ListAgenda>()("personal-assistant/ListAgenda", {
	success: Schema.Array(AgendaEvent),
	staleTime: "30 seconds",
	tags: [AgendaTag],
}) {
	static readonly layer = this.toLayer(Assistant.useSync((assistant) => () => assistant.agenda))
}
