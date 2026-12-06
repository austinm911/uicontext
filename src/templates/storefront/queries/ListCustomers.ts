import { Query } from "effect/ui"
import { Schema } from "effect"
import { Customer, OrdersTag } from "../domain/Store.ts"
import { Store } from "../services/Store.ts"
import { Unreachable } from "../../shared/sample.ts"

/** Every customer with their order count and spend. */
export class ListCustomers extends Query.Service<ListCustomers>()("store/ListCustomers", {
	success: Schema.Array(Customer),
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [OrdersTag],
}) {
	static readonly layer = this.toLayer(Store.useSync((store) => () => store.customers))
}
