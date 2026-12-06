import { Query } from "effect/ui"
import { Schema } from "effect"
import { Customer, HelpdeskTag } from "../domain/Helpdesk.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Helpdesk } from "../services/Helpdesk.ts"

/** Every customer. */
export class ListCustomers extends Query.Service<ListCustomers>()("helpdesk/ListCustomers", {
	success: Schema.Array(Customer),
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [HelpdeskTag],
}) {
	static readonly layer = this.toLayer(Helpdesk.useSync((desk) => () => desk.customers))
}
