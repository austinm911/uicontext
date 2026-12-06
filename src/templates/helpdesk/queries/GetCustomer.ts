import { Query } from "effect/ui"
import { Schema } from "effect"
import { CustomerDetail, HelpdeskNotFound, HelpdeskTag } from "../domain/Helpdesk.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Helpdesk } from "../services/Helpdesk.ts"

/** One customer, their org and their tickets. */
export class GetCustomer extends Query.Service<GetCustomer>()("helpdesk/GetCustomer", {
	args: { id: Schema.String },
	success: CustomerDetail,
	error: Schema.Union([HelpdeskNotFound, Unreachable]),
	staleTime: "30 seconds",
	tags: [HelpdeskTag],
}) {
	static readonly layer = this.toLayer(Helpdesk.useSync((desk) => ({ id }) => desk.customer(id)))
}
