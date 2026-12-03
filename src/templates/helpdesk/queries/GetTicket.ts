import { Query } from "@effect/ui"
import { Schema } from "effect"
import { TicketDetail, HelpdeskNotFound, HelpdeskTag } from "../domain/Helpdesk.ts"
import { Helpdesk } from "../services/Helpdesk.ts"

/** One ticket: its conversation, requester, history, the drafted reply and a likely duplicate. */
export class GetTicket extends Query.Service<GetTicket>()("helpdesk/GetTicket", {
	args: { id: Schema.String },
	success: TicketDetail,
	error: HelpdeskNotFound,
	staleTime: "30 seconds",
	tags: [HelpdeskTag],
}) {
	static readonly layer = this.toLayer(Helpdesk.useSync((desk) => ({ id }) => desk.ticket(id)))
}
