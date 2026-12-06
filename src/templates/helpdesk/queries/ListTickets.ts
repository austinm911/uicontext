import { Query } from "effect/ui"
import { Schema } from "effect"
import { Ticket, HelpdeskTag } from "../domain/Helpdesk.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Helpdesk } from "../services/Helpdesk.ts"

/** Every ticket, with its SLA clock. Views filter and sort them on the client. */
export class ListTickets extends Query.Service<ListTickets>()("helpdesk/ListTickets", {
	success: Schema.Array(Ticket),
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [HelpdeskTag],
}) {
	static readonly layer = this.toLayer(Helpdesk.useSync((desk) => () => desk.tickets))
}
