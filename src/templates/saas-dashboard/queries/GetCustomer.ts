import { Query } from "@effect/ui"
import { Schema } from "effect"
import { CustomerDetail, CustomersTag, DashboardNotFound } from "../domain/Dashboard.ts"
import { Dashboard } from "../services/Dashboard.ts"

/** One account with its timeline, notes, plan and invoices. */
export class GetCustomer extends Query.Service<GetCustomer>()("dashboard/GetCustomer", {
	args: { id: Schema.String },
	success: CustomerDetail,
	error: DashboardNotFound,
	staleTime: "5 minutes",
	tags: [CustomersTag],
}) {
	static readonly layer = this.toLayer(Dashboard.useSync((dashboard) => ({ id }) => dashboard.customer(id)))
}
