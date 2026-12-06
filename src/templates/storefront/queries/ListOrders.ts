import { Query } from "effect/ui"
import { Schema } from "effect"
import { Order, OrdersTag } from "../domain/Store.ts"
import { Store } from "../services/Store.ts"
import { Unreachable } from "../../shared/sample.ts"

/** Every order, newest first. */
export class ListOrders extends Query.Service<ListOrders>()("store/ListOrders", {
	success: Schema.Array(Order),
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [OrdersTag],
}) {
	static readonly layer = this.toLayer(Store.useSync((store) => () => store.orders))
}
