import { Query } from "@effect/ui"
import { Schema } from "effect"
import { Customer, CustomersTag } from "../domain/Dashboard.ts"
import { Dashboard } from "../services/Dashboard.ts"

/** Every account. */
export class ListCustomers extends Query.Service<ListCustomers>()("dashboard/ListCustomers", {
	success: Schema.Array(Customer),
	staleTime: "5 minutes",
	tags: [CustomersTag],
}) {
	static readonly layer = this.toLayer(Dashboard.useSync((dashboard) => () => dashboard.customers))
}
