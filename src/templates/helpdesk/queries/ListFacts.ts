import { Query } from "effect/ui"
import { Schema } from "effect"
import { TicketFact, HelpdeskTag } from "../domain/Helpdesk.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Helpdesk } from "../services/Helpdesk.ts"

/** Every ticket reduced to what reports count, history included. */
export class ListFacts extends Query.Service<ListFacts>()("helpdesk/ListFacts", {
	success: Schema.Array(TicketFact),
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [HelpdeskTag],
}) {
	static readonly layer = this.toLayer(Helpdesk.useSync((desk) => () => desk.facts))
}
